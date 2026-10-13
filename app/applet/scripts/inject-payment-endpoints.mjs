import fs from 'fs';

let code = fs.readFileSync('server.js', 'utf8');

const targetAnchor = "app.post('/api/payments/donate', async (req, res) => {";
if (!code.includes(targetAnchor)) {
  console.error('Target anchor not found!');
  process.exit(1);
}

// 1. Add crypto import if not present
if (!code.includes("import crypto from 'crypto';") && !code.includes("const crypto = require('crypto');")) {
  code = "import crypto from 'crypto';\n" + code;
  console.log('Added crypto import at top');
}

// 2. Add Razorpay verification and Webhook endpoints right before app.post('/api/payments/donate'
const verifyAndWebhookEndpoints = `  // ==========================================================================
  // PHASE 4: RAZORPAY PAYMENT SIGNATURE VERIFICATION ENDPOINT
  // ==========================================================================
  app.post('/api/payments/razorpay/verify', async (req, res) => {
    try {
      const {
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature,
        candidateId,
        donorName,
        donorEmail,
        donorPhone,
        volunteerId,
        referralCode
      } = req.body || {};

      if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
        return res.status(400).json({
          success: false,
          error: 'Missing required Razorpay verification parameters: order ID, payment ID, or signature.'
        });
      }

      const activePool = getDbPool();
      let gatewayKeySecret = serverPaymentsConfig.gatewayKeySecret || '';
      if (activePool) {
        try {
          const rzpRow = await getPaymentGatewayConfig(activePool, 'Razorpay');
          if (rzpRow && rzpRow.key_secret) {
            gatewayKeySecret = rzpRow.key_secret;
          }
        } catch (gwErr) {
          console.warn('[Razorpay Verify] Config warning:', gwErr.message);
        }
      }

      if (!gatewayKeySecret) {
        return res.status(503).json({
          success: false,
          error: 'Payment gateway secret key is unconfigured on the server. Cannot authoritatively verify payment signature.'
        });
      }

      // Verify HMAC SHA256 signature
      const expectedSignature = crypto
        .createHmac('sha256', gatewayKeySecret)
        .update(razorpay_order_id + '|' + razorpay_payment_id)
        .digest('hex');

      if (expectedSignature !== razorpay_signature) {
        if (activePool) {
          await activePool.query(
            "UPDATE payment_transactions SET status = 'FAILED', reconciliation_status = 'SIGNATURE_MISMATCH', updated_at = NOW() WHERE provider_order_id = $1;",
            [razorpay_order_id]
          ).catch(() => {});
        }
        return res.status(400).json({
          success: false,
          error: 'Invalid Razorpay payment signature. Payment cannot be verified as authentic.'
        });
      }

      // Update payment_transactions in database to VERIFIED / RECONCILED
      let recordedTxn = null;
      if (activePool) {
        const updateRes = await activePool.query(
          "UPDATE payment_transactions SET provider_payment_id = $1, status = 'VERIFIED', reconciliation_status = 'RECONCILED', paid_at = NOW(), updated_at = NOW() WHERE provider_order_id = $2 RETURNING *;",
          [razorpay_payment_id, razorpay_order_id]
        );
        recordedTxn = updateRes.rows[0] || null;

        // Also record verified contribution in donations table
        if (recordedTxn) {
          await activePool.query(
            "INSERT INTO donations (donor_name, email, phone, amount, currency, transaction_id, payment_method, status, created_at) VALUES ($1, $2, $3, $4, 'INR', $5, 'Razorpay', 'VERIFIED', NOW()) ON CONFLICT DO NOTHING;",
            [
              recordedTxn.donor_name || donorName || 'Anonymous',
              recordedTxn.donor_email || donorEmail || '',
              recordedTxn.donor_phone || donorPhone || '',
              recordedTxn.amount,
              razorpay_payment_id
            ]
          ).catch((e) => console.warn('[Donations Sync Note]:', e.message));
        }
      }

      res.json({
        success: true,
        message: 'Payment signature verified successfully. Transaction marked as VERIFIED and RECONCILED.',
        paymentId: razorpay_payment_id,
        orderId: razorpay_order_id,
        transaction: recordedTxn
      });
    } catch (err) {
      console.error('[Razorpay Verify Error]:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // ==========================================================================
  // PHASE 4: RAZORPAY WEBHOOK HANDLER (SECURE & IDEMPOTENT)
  // ==========================================================================
  app.post('/api/payments/razorpay/webhook', async (req, res) => {
    try {
      const webhookSignature = req.headers['x-razorpay-signature'];
      if (!webhookSignature) {
        return res.status(400).json({ success: false, error: 'Missing x-razorpay-signature header.' });
      }

      const activePool = getDbPool();
      let webhookSecret = '';
      if (activePool) {
        try {
          const rzpRow = await getPaymentGatewayConfig(activePool, 'Razorpay');
          if (rzpRow) webhookSecret = rzpRow.webhook_secret || '';
        } catch (_) {}
      }

      if (!webhookSecret) {
        return res.status(503).json({
          success: false,
          error: 'Webhook secret is not configured on server. Cannot verify webhook authenticity.'
        });
      }

      const rawBody = JSON.stringify(req.body);
      const expectedWebhookSig = crypto
        .createHmac('sha256', webhookSecret)
        .update(rawBody)
        .digest('hex');

      if (expectedWebhookSig !== webhookSignature) {
        return res.status(400).json({ success: false, error: 'Invalid webhook signature.' });
      }

      const eventPayload = req.body || {};
      const eventId = eventPayload.event_id || eventPayload.id || ('ev_' + Date.now());
      const eventType = eventPayload.event;
      const paymentEntity = eventPayload.payload?.payment?.entity || {};
      const orderId = paymentEntity.order_id;
      const paymentId = paymentEntity.id;

      if (activePool && orderId) {
        if (eventType === 'payment.captured') {
          await activePool.query(
            "UPDATE payment_transactions SET provider_payment_id = $1, status = 'VERIFIED', reconciliation_status = 'RECONCILED', webhook_event_id = $2, paid_at = NOW(), updated_at = NOW() WHERE provider_order_id = $3;",
            [paymentId, eventId, orderId]
          );
        } else if (eventType === 'payment.failed') {
          await activePool.query(
            "UPDATE payment_transactions SET provider_payment_id = $1, status = 'FAILED', reconciliation_status = 'FAILED_AT_GATEWAY', webhook_event_id = $2, updated_at = NOW() WHERE provider_order_id = $3;",
            [paymentId, eventId, orderId]
          );
        }
      }

      res.status(200).json({ status: 'ok', receivedEvent: eventType, eventId });
    } catch (err) {
      console.error('[Razorpay Webhook Error]:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  });

`;

code = code.replace(targetAnchor, verifyAndWebhookEndpoints + '  ' + targetAnchor);
console.log('Successfully inserted verify and webhook endpoints');
fs.writeFileSync('server.js', code);
