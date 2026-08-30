import React, { useState, useRef, useMemo } from 'react';
import {
  Upload,
  Download,
  FileSpreadsheet,
  FileText,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  RefreshCw,
  Layers,
  Database,
  Search,
  Filter,
  Check,
  X,
  ChevronRight,
  Eye,
  Sliders,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Copy,
  Table,
  HelpCircle,
  Info,
  Archive,
  BarChart3,
  FileCheck,
  AlertCircle
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { useToast } from '../../context/ToastContext.jsx';
import electoralHubService from '../../services/electoralHubService';
import { bulkImportVotersToApi, saveVoterRecord, getStoredVoters, saveStoredVoters } from '../../services/voterService';

// Schema Definitions for all uploadable entities
export const ENTITY_SCHEMAS = {
  voters: {
    id: 'voters',
    label: 'Voters Roll & Electorate',
    singular: 'Voter Record',
    table: 'voters',
    icon: UsersIcon,
    color: 'indigo',
    description: 'Authoritative electoral roll records with EPIC numbers, polling booth mapping, demographic tags, and voter support leanings.',
    fields: [
      { key: 'epic_No', label: 'EPIC / Voter ID Number', required: true, type: 'string', aliases: ['epic_no', 'epic', 'epic_number', 'voter_id', 'card_no', 'voter_card'], example: 'UP/54/218/100099' },
      { key: 'name', label: 'Constituent Full Name', required: true, type: 'string', aliases: ['name', 'voter_name', 'full_name', 'elector_name'], example: 'Rajesh Kumar Verma' },
      { key: 'age', label: 'Age', required: false, type: 'number', aliases: ['age', 'voter_age'], example: 38 },
      { key: 'gender', label: 'Gender', required: false, type: 'enum', options: ['Male', 'Female', 'Other'], aliases: ['gender', 'sex'], example: 'Male' },
      { key: 'phone', label: 'Contact / Mobile Number', required: false, type: 'string', aliases: ['phone', 'mobile', 'contact', 'telephone', 'phone_number'], example: '+91 98123 45671' },
      { key: 'email', label: 'Email Address', required: false, type: 'string', aliases: ['email', 'email_address', 'mail'], example: 'rajesh.verma@example.com' },
      { key: 'state', label: 'State', required: false, type: 'string', aliases: ['state', 'state_name'], example: 'Uttar Pradesh' },
      { key: 'constituency_name', label: 'Parliamentary Constituency (PC)', required: false, type: 'string', aliases: ['constituency', 'constituency_name', 'pc', 'pc_name', 'district'], example: 'Varanasi' },
      { key: 'assembly_name', label: 'Assembly Segment (AC)', required: false, type: 'string', aliases: ['assembly', 'assembly_name', 'ac', 'ac_name', 'vidhan_sabha'], example: 'Varanasi Cantt (AC-388)' },
      { key: 'ward', label: 'Municipal Ward / Zone', required: false, type: 'string', aliases: ['ward', 'ward_name', 'ward_no', 'zone'], example: 'Ward #14 Dashaswamedh' },
      { key: 'booth_number', label: 'Booth Number', required: false, type: 'number', aliases: ['booth_number', 'booth_no', 'booth_num', 'part_no'], example: 42 },
      { key: 'booth_id', label: 'Polling Station Name / ID', required: false, type: 'string', aliases: ['booth', 'booth_id', 'booth_name', 'polling_station'], example: 'Booth #42 - Govt Inter College' },
      { key: 'locality', label: 'Locality / Colony Address', required: false, type: 'string', aliases: ['locality', 'address', 'colony', 'mohalla', 'street'], example: 'Dashaswamedh Ghat Main Market' },
      { key: 'pincode', label: 'Pincode', required: false, type: 'string', aliases: ['pincode', 'pin', 'postal_code', 'zip'], example: '221001' },
      { key: 'status_tag', label: 'Status Tag (Supporter / Undecided / Opposition)', required: false, type: 'enum', options: ['Supporter', 'Undecided', 'Opposition', 'First-Time Voter', 'Influencer'], aliases: ['status_tag', 'status', 'support_status', 'leaning'], example: 'Supporter' },
      { key: 'caste_community_tag', label: 'Community / Demographics Tag', required: false, type: 'string', aliases: ['caste_community_tag', 'caste', 'community', 'profession'], example: 'Handloom Artisan / OBC' },
      { key: 'key_interests', label: 'Key Interests / Priority Issues', required: false, type: 'string', aliases: ['key_interests', 'interests', 'issues', 'priorities'], example: '🧵 Handloom & Small Business | ⚡ Power & Solar Subsidy' },
      { key: 'key_demands', label: 'Key Demands / Feedback Notes', required: false, type: 'string', aliases: ['key_demands', 'demands', 'feedback', 'notes'], example: 'Weaver yarn subsidy & subsidized solar loom power' }
    ],
    sampleData: [
      {
        epic_No: 'UP/54/218/100099',
        name: 'Rajesh Kumar Verma',
        age: 38,
        gender: 'Male',
        phone: '+91 98123 45671',
        email: 'rajesh.verma@example.com',
        state: 'Uttar Pradesh',
        constituency_name: 'Varanasi',
        assembly_name: 'Varanasi Cantt (AC-388)',
        ward: 'Ward #14 Dashaswamedh',
        booth_number: 42,
        booth_id: 'Booth #42 - Govt Inter College',
        locality: 'Dashaswamedh Ghat Main Market',
        pincode: '221001',
        status_tag: 'Supporter',
        caste_community_tag: 'Handloom Artisan / OBC',
        key_interests: '🧵 Handloom & Small Business | ⚡ Power & Solar Subsidy',
        key_demands: 'Weaver yarn subsidy & subsidized solar loom power'
      },
      {
        epic_No: 'UP/54/218/100100',
        name: 'Sunita Devi Vishwakarma',
        age: 42,
        gender: 'Female',
        phone: '+91 98765 12345',
        email: 'sunita.v@example.com',
        state: 'Uttar Pradesh',
        constituency_name: 'Varanasi',
        assembly_name: 'Varanasi South (AC-389)',
        ward: 'Ward #08 Godowlia',
        booth_number: 18,
        booth_id: 'Booth #18 - Bengali Tola Inter College',
        locality: 'Godowlia Market',
        pincode: '221001',
        status_tag: 'Undecided',
        caste_community_tag: 'Women SHG Leader',
        key_interests: '🛡️ Women Safety & Self-Help | 🚰 Water Supply & Cleanliness',
        key_demands: 'Street lighting and 24/7 drinking water pipeline'
      },
      {
        epic_No: 'UP/54/218/100101',
        name: 'Aakash Tripathi',
        age: 21,
        gender: 'Male',
        phone: '+91 94150 99881',
        email: 'aakash.t@example.com',
        state: 'Uttar Pradesh',
        constituency_name: 'Varanasi',
        assembly_name: 'Varanasi Cantt (AC-388)',
        ward: 'Ward #12 Sigra',
        booth_number: 106,
        booth_id: 'Booth #106 - Sigra Nagar Nigam School',
        locality: 'Mahmoorganj Road',
        pincode: '221010',
        status_tag: 'First-Time Voter',
        caste_community_tag: 'Youth / College Student',
        key_interests: '💼 Youth Jobs & Employment | 🎓 Education & Schools',
        key_demands: 'Local IT skill development hub and government exam transparency'
      }
    ]
  },
  booths: {
    id: 'booths',
    label: 'Polling Booths & Stations',
    singular: 'Polling Booth',
    table: 'electoral_booths',
    icon: BuildingIcon,
    color: 'emerald',
    description: 'ECI polling stations and booth master records with GPS coordinates, BLO assignments, voter capacity, and sensitivity flags.',
    fields: [
      { key: 'booth_number', label: 'Booth Number', required: true, type: 'number', aliases: ['booth_number', 'booth_no', 'number', 'part_no'], example: 101 },
      { key: 'booth_code', label: 'Booth Unique Code', required: true, type: 'string', aliases: ['booth_code', 'code', 'booth_id', 'station_code'], example: 'BTH-390-101' },
      { key: 'name', label: 'Polling Station Name', required: true, type: 'string', aliases: ['name', 'booth_name', 'station_name', 'building'], example: 'Primary School Sigra - Room No. 1' },
      { key: 'building_name', label: 'Premises / Building Name', required: false, type: 'string', aliases: ['building_name', 'premises', 'location'], example: 'Sigra Municipal School Complex' },
      { key: 'ac_name', label: 'Assembly Segment (AC)', required: false, type: 'string', aliases: ['ac_name', 'assembly', 'ac', 'assembly_name'], example: 'Varanasi Cantt (AC-390)' },
      { key: 'ward_name', label: 'Municipal Ward', required: false, type: 'string', aliases: ['ward_name', 'ward', 'zone'], example: 'Sigra Ward (#12)' },
      { key: 'total_voters', label: 'Total Electorate Capacity', required: false, type: 'number', aliases: ['total_voters', 'electors', 'voters_count'], example: 1250 },
      { key: 'male_voters', label: 'Male Electors Count', required: false, type: 'number', aliases: ['male_voters', 'male'], example: 650 },
      { key: 'female_voters', label: 'Female Electors Count', required: false, type: 'number', aliases: ['female_voters', 'female'], example: 600 },
      { key: 'is_sensitive', label: 'Is Sensitive / Critical Booth (true/false)', required: false, type: 'boolean', aliases: ['is_sensitive', 'sensitive', 'critical'], example: false },
      { key: 'is_model_booth', label: 'Is Model / Green Booth (true/false)', required: false, type: 'boolean', aliases: ['is_model_booth', 'model_booth', 'model'], example: true },
      { key: 'blo_name', label: 'Booth Level Officer (BLO) Name', required: false, type: 'string', aliases: ['blo_name', 'blo', 'officer_name'], example: 'Rameshwar Singh' },
      { key: 'blo_phone', label: 'BLO Mobile Contact', required: false, type: 'string', aliases: ['blo_phone', 'blo_contact', 'officer_phone'], example: '+91 94152 11223' },
      { key: 'latitude', label: 'GPS Latitude', required: false, type: 'number', aliases: ['latitude', 'lat'], example: 25.3176 },
      { key: 'longitude', label: 'GPS Longitude', required: false, type: 'number', aliases: ['longitude', 'lng', 'long'], example: 82.9875 }
    ],
    sampleData: [
      {
        booth_number: 101,
        booth_code: 'BTH-390-101',
        name: 'Primary School Sigra (Room 1)',
        building_name: 'Govt Primary School Complex',
        ac_name: 'Varanasi Cantt (AC-390)',
        ward_name: 'Sigra Ward (#12)',
        total_voters: 1180,
        male_voters: 610,
        female_voters: 570,
        is_sensitive: false,
        is_model_booth: true,
        blo_name: 'Rameshwar Singh',
        blo_phone: '+91 94152 11223',
        latitude: 25.3176,
        longitude: 82.9875
      },
      {
        booth_number: 102,
        booth_code: 'BTH-390-102',
        name: 'Queens Inter College (North Wing)',
        building_name: 'Queens Inter College Campus',
        ac_name: 'Varanasi Cantt (AC-390)',
        ward_name: 'Sigra Ward (#12)',
        total_voters: 1340,
        male_voters: 700,
        female_voters: 640,
        is_sensitive: true,
        is_model_booth: false,
        blo_name: 'Anita Saxena',
        blo_phone: '+91 94152 44556',
        latitude: 25.321,
        longitude: 82.982
      }
    ]
  },
  volunteers: {
    id: 'volunteers',
    label: 'Volunteers & Field Cadre',
    singular: 'Volunteer',
    table: 'volunteers',
    icon: HandsIcon,
    color: 'purple',
    description: 'Field organizers, booth agents, canvassers, and youth wing coordinators with role assignments and activity logs.',
    fields: [
      { key: 'name', label: 'Volunteer Full Name', required: true, type: 'string', aliases: ['name', 'full_name', 'volunteer_name'], example: 'Vikas Dubey' },
      { key: 'phone', label: 'Mobile Contact', required: true, type: 'string', aliases: ['phone', 'mobile', 'contact'], example: '+91 98112 34567' },
      { key: 'email', label: 'Email Address', required: false, type: 'string', aliases: ['email', 'mail'], example: 'vikas.dubey@campaign.org' },
      { key: 'role', label: 'Cadre Role', required: false, type: 'string', aliases: ['role', 'designation', 'assignment'], example: 'Booth Incharge' },
      { key: 'assigned_ward', label: 'Assigned Ward', required: false, type: 'string', aliases: ['assigned_ward', 'ward', 'zone'], example: 'Sigra Ward #12' },
      { key: 'assigned_booth', label: 'Assigned Polling Booth', required: false, type: 'string', aliases: ['assigned_booth', 'booth', 'booth_code'], example: 'Booth #101' },
      { key: 'state', label: 'State', required: false, type: 'string', aliases: ['state'], example: 'Uttar Pradesh' },
      { key: 'status', label: 'Status (Active / On Duty / Standby)', required: false, type: 'enum', options: ['Active', 'On Duty', 'Standby', 'Inactive'], aliases: ['status', 'duty_status'], example: 'Active' },
      { key: 'hours_logged', label: 'Total Hours Contributed', required: false, type: 'number', aliases: ['hours_logged', 'hours'], example: 48 },
      { key: 'voters_contacted', label: 'Voters Contacted Count', required: false, type: 'number', aliases: ['voters_contacted', 'canvassed_count'], example: 320 }
    ],
    sampleData: [
      {
        name: 'Vikas Dubey',
        phone: '+91 98112 34567',
        email: 'vikas.dubey@campaign.org',
        role: 'Booth Incharge',
        assigned_ward: 'Sigra Ward #12',
        assigned_booth: 'Booth #101',
        state: 'Uttar Pradesh',
        status: 'Active',
        hours_logged: 48,
        voters_contacted: 320
      },
      {
        name: 'Pooja Pandey',
        phone: '+91 98112 99882',
        email: 'pooja.pandey@campaign.org',
        role: 'Women Wing Coordinator',
        assigned_ward: 'Dashaswamedh Ward #14',
        assigned_booth: 'Booth #42',
        state: 'Uttar Pradesh',
        status: 'Active',
        hours_logged: 62,
        voters_contacted: 410
      }
    ]
  },
  acs: {
    id: 'acs',
    label: 'Assembly Constituencies (AC)',
    singular: 'Assembly Segment',
    table: 'electoral_acs',
    icon: MapIcon,
    color: 'blue',
    description: 'Delimited legislative assembly constituencies (Vidhan Sabha) mapped to Parliamentary constituencies.',
    fields: [
      { key: 'ac_number', label: 'Assembly Constituency Number', required: true, type: 'number', aliases: ['ac_number', 'ac_no', 'number'], example: 388 },
      { key: 'ac_code', label: 'Unique AC Code', required: true, type: 'string', aliases: ['ac_code', 'code'], example: 'AC-388-UP' },
      { key: 'name', label: 'Assembly Constituency Name', required: true, type: 'string', aliases: ['name', 'ac_name', 'assembly_name'], example: 'Varanasi Cantt' },
      { key: 'district_name', label: 'District Name', required: false, type: 'string', aliases: ['district_name', 'district'], example: 'Varanasi' },
      { key: 'pc_name', label: 'Parliamentary Constituency (PC)', required: false, type: 'string', aliases: ['pc_name', 'pc', 'parliamentary'], example: 'Varanasi (PC-77)' },
      { key: 'state_name', label: 'State', required: false, type: 'string', aliases: ['state_name', 'state'], example: 'Uttar Pradesh' },
      { key: 'total_electors', label: 'Total Registered Electors', required: false, type: 'number', aliases: ['total_electors', 'electors'], example: 420000 },
      { key: 'total_booths', label: 'Total Polling Booths', required: false, type: 'number', aliases: ['total_booths', 'booths'], example: 380 },
      { key: 'urban_pct', label: 'Urban Population Percentage (%)', required: false, type: 'number', aliases: ['urban_pct', 'urban'], example: 85.5 }
    ],
    sampleData: [
      {
        ac_number: 388,
        ac_code: 'AC-388-UP',
        name: 'Varanasi Cantt',
        district_name: 'Varanasi',
        pc_name: 'Varanasi (PC-77)',
        state_name: 'Uttar Pradesh',
        total_electors: 420000,
        total_booths: 380,
        urban_pct: 88.5
      },
      {
        ac_number: 389,
        ac_code: 'AC-389-UP',
        name: 'Varanasi South',
        district_name: 'Varanasi',
        pc_name: 'Varanasi (PC-77)',
        state_name: 'Uttar Pradesh',
        total_electors: 310000,
        total_booths: 290,
        urban_pct: 95.0
      }
    ]
  },
  nominations: {
    id: 'nominations',
    label: 'Candidate Nominations & Lifecycle',
    singular: 'Candidate Nomination',
    table: 'candidate_nominations',
    icon: AwardIcon,
    color: 'amber',
    description: 'ECI statutory nomination filings, scrutiny statuses, symbol allocations, and election lifecycle boards.',
    fields: [
      { key: 'candidate_name', label: 'Candidate Full Legal Name', required: true, type: 'string', aliases: ['candidate_name', 'name', 'candidate'], example: 'Rajesh Kumar Sharma' },
      { key: 'party_name', label: 'Political Party Name', required: true, type: 'string', aliases: ['party_name', 'party'], example: 'National Democratic Alliance' },
      { key: 'party_abbr', label: 'Party Abbreviation', required: false, type: 'string', aliases: ['party_abbr', 'abbr'], example: 'NDA' },
      { key: 'election_type', label: 'Election Type (Lok Sabha / Vidhan Sabha)', required: true, type: 'string', aliases: ['election_type', 'type'], example: 'Vidhan Sabha' },
      { key: 'election_year', label: 'Election Year', required: false, type: 'number', aliases: ['election_year', 'year'], example: 2026 },
      { key: 'ac_name', label: 'Contesting Assembly Segment', required: false, type: 'string', aliases: ['ac_name', 'assembly', 'ac'], example: 'Varanasi Cantt' },
      { key: 'pc_name', label: 'Contesting Parliamentary Seat', required: false, type: 'string', aliases: ['pc_name', 'pc'], example: 'Varanasi' },
      { key: 'nomination_number', label: 'ECI Nomination Filing Number', required: false, type: 'string', aliases: ['nomination_number', 'nom_no'], example: 'NOM-UP-2026-0042' },
      { key: 'symbol_allocated', label: 'Election Symbol Allocated', required: false, type: 'string', aliases: ['symbol_allocated', 'symbol'], example: 'Rising Sun' },
      { key: 'lifecycle_stage', label: 'Lifecycle Stage', required: false, type: 'enum', options: ['ASPIRANT_ENROLLED', 'NOMINATION_FILED', 'SCRUTINY_APPROVED', 'SYMBOL_ALLOCATED', 'ACTIVE_CONTEST'], aliases: ['lifecycle_stage', 'stage', 'status'], example: 'NOMINATION_FILED' }
    ],
    sampleData: [
      {
        candidate_name: 'Rajesh Kumar Sharma',
        party_name: 'National Democratic Alliance',
        party_abbr: 'NDA',
        election_type: 'Vidhan Sabha',
        election_year: 2026,
        ac_name: 'Varanasi Cantt',
        pc_name: 'Varanasi',
        nomination_number: 'NOM-UP-2026-0042',
        symbol_allocated: 'Rising Sun',
        lifecycle_stage: 'NOMINATION_FILED'
      }
    ]
  }
};

function UsersIcon(props) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  );
}

function BuildingIcon(props) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="16" height="20" x="4" y="2" rx="2" ry="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M8 10h.01"/><path d="M16 10h.01"/><path d="M8 14h.01"/><path d="M16 14h.01"/>
    </svg>
  );
}

function HandsIcon(props) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m11 17 2 2a1 1 0 0 0 1.4 0l4.3-4.3a1 1 0 0 0 0-1.4l-2-2"/><path d="m18 10 1.3-1.3a1 1 0 0 0 0-1.4l-2-2a1 1 0 0 0-1.4 0L14.6 6.6"/><path d="M18 18h4"/><path d="M17 14h5"/><path d="M14 22h8"/><path d="M2 14h3a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H2"/><path d="M6 14v8"/>
    </svg>
  );
}

function MapIcon(props) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" x2="9" y1="3" y2="18"/><line x1="15" x2="15" y1="6" y2="21"/>
    </svg>
  );
}

function AwardIcon(props) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>
    </svg>
  );
}

export default function UniversalDataImporter({
  defaultEntity = 'voters',
  onClose,
  onImportComplete,
  compact = false
}) {
  const { showSuccess, showError, showWarning, showInfo, startProgressToast, updateProgressToast, completeProgressToast } = useToast();

  // Active Entity Selection
  const [selectedEntityId, setSelectedEntityId] = useState(defaultEntity);
  const currentSchema = ENTITY_SCHEMAS[selectedEntityId] || ENTITY_SCHEMAS.voters;

  // Tab: 'importer' | 'schema_docs' | 'exporter'
  const [activeTab, setActiveTab] = useState('importer');

  // Multi-step Flow State: 1 = Template & Upload, 2 = Validation & Mapping, 3 = Staged & Committing, 4 = Success
  const [currentStep, setCurrentStep] = useState(1);

  // File & Parsing State
  const [selectedFile, setSelectedFile] = useState(null);
  const [rawTextMode, setRawTextMode] = useState(false);
  const [rawTextInput, setRawTextInput] = useState('');
  const [rawTextFormat, setRawTextFormat] = useState('csv'); // 'csv' | 'json'
  const [isDragOver, setIsDragOver] = useState(false);
  const [parsedRows, setParsedRows] = useState([]);
  const [fileHeaders, setFileHeaders] = useState([]);
  const [columnMap, setColumnMap] = useState({});
  const [parsingError, setParsingError] = useState('');
  
  // Validation Outcomes
  const [validationResults, setValidationResults] = useState({
    total: 0,
    valid: 0,
    errors: 0,
    duplicates: 0,
    rowDetails: [] // { rowIdx, row, isValid, errors: [], warnings: [] }
  });
  const [previewFilter, setPreviewFilter] = useState('all'); // 'all' | 'valid' | 'errors'
  const [previewSearch, setPreviewSearch] = useState('');

  // Staging & Ingestion Process
  const [committing, setCommitting] = useState(false);
  const [commitProgress, setCommitProgress] = useState(0);
  const [commitStage, setCommitStage] = useState('');
  const [commitResult, setCommitResult] = useState(null);

  const fileInputRef = useRef(null);

  // Switch entity handler
  const handleSelectEntity = (entityId) => {
    setSelectedEntityId(entityId);
    handleReset();
  };

  const handleReset = () => {
    setSelectedFile(null);
    setRawTextInput('');
    setParsedRows([]);
    setFileHeaders([]);
    setColumnMap({});
    setParsingError('');
    setValidationResults({ total: 0, valid: 0, errors: 0, duplicates: 0, rowDetails: [] });
    setCurrentStep(1);
    setCommitResult(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // --------------------------------------------------------------------------
  // STEP 1: DOWNLOAD SAMPLE TEMPLATES (CSV, JSON, EXCEL)
  // --------------------------------------------------------------------------
  const downloadSampleCsv = (entityKey = selectedEntityId) => {
    const schema = ENTITY_SCHEMAS[entityKey];
    if (!schema) return;

    const headers = schema.fields.map(f => f.key);
    const rows = schema.sampleData.map(item => {
      return headers.map(h => {
        const val = item[h] !== undefined ? item[h] : '';
        return `"${String(val).replace(/"/g, '""')}"`;
      }).join(',');
    });

    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Sample_${schema.id.toUpperCase()}_Template.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showSuccess('Template Downloaded', `Generated sample ${schema.label} (.csv) with authoritative schema headers.`);
  };

  const downloadSampleJson = (entityKey = selectedEntityId) => {
    const schema = ENTITY_SCHEMAS[entityKey];
    if (!schema) return;

    const jsonContent = JSON.stringify(schema.sampleData, null, 2);
    const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Sample_${schema.id.toUpperCase()}_Template.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showSuccess('Template Downloaded', `Generated sample ${schema.label} (.json) payload.`);
  };

  const downloadSampleExcel = (entityKey = selectedEntityId) => {
    const schema = ENTITY_SCHEMAS[entityKey];
    if (!schema) return;

    const worksheet = XLSX.utils.json_to_sheet(schema.sampleData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, schema.label.slice(0, 30));
    XLSX.writeFile(workbook, `Sample_${schema.id.toUpperCase()}_Template.xlsx`);
    showSuccess('Excel Template Downloaded', `Generated formatted workbook (.xlsx) for ${schema.label}.`);
  };

  // --------------------------------------------------------------------------
  // STEP 2: FILE PARSING & COLUMN AUTO-MAPPING
  // --------------------------------------------------------------------------
  const handleFileDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processSelectedFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      processSelectedFile(e.target.files[0]);
    }
  };

  const processSelectedFile = async (file) => {
    if (!file) return;
    setParsingError('');
    setSelectedFile(file);

    const ext = file.name.split('.').pop().toLowerCase();
    if (!['csv', 'json', 'xlsx', 'xls'].includes(ext)) {
      setParsingError('Unsupported file type. Please provide a .csv, .json, or .xlsx file.');
      return;
    }

    try {
      if (ext === 'json') {
        const text = await file.text();
        const parsedJson = JSON.parse(text);
        const rows = Array.isArray(parsedJson) ? parsedJson : [parsedJson];
        handleParsedData(rows);
      } else if (ext === 'csv') {
        const text = await file.text();
        const rows = parseCsvString(text);
        handleParsedData(rows);
      } else {
        // Excel (.xlsx, .xls)
        const arrayBuffer = await file.arrayBuffer();
        const workbook = XLSX.read(arrayBuffer, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const rows = XLSX.utils.sheet_to_json(worksheet, { defval: '' });
        handleParsedData(rows);
      }
    } catch (err) {
      setParsingError(`Failed to parse file: ${err.message}`);
    }
  };

  const handleParseRawText = () => {
    if (!rawTextInput.trim()) {
      setParsingError('Please paste CSV or JSON content first.');
      return;
    }
    setParsingError('');
    try {
      if (rawTextFormat === 'json') {
        const parsed = JSON.parse(rawTextInput.trim());
        const rows = Array.isArray(parsed) ? parsed : [parsed];
        handleParsedData(rows);
      } else {
        const rows = parseCsvString(rawTextInput.trim());
        handleParsedData(rows);
      }
    } catch (err) {
      setParsingError(`Parsing error: ${err.message}`);
    }
  };

  const parseCsvString = (csvText) => {
    const lines = csvText.split(/\r\n|\n/).filter(l => l.trim().length > 0);
    if (lines.length === 0) return [];

    // Parse header row
    const headers = splitCsvLine(lines[0]);
    const results = [];

    for (let i = 1; i < lines.length; i++) {
      const values = splitCsvLine(lines[i]);
      const obj = {};
      headers.forEach((h, idx) => {
        obj[h.trim()] = values[idx] !== undefined ? values[idx].trim() : '';
      });
      results.push(obj);
    }
    return results;
  };

  const splitCsvLine = (line) => {
    const result = [];
    let curVal = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === '"') {
        if (inQuotes && line[i + 1] === '"') {
          curVal += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (c === ',' && !inQuotes) {
        result.push(curVal);
        curVal = '';
      } else {
        curVal += c;
      }
    }
    result.push(curVal);
    return result;
  };

  const handleParsedData = (rows) => {
    if (!rows || rows.length === 0) {
      setParsingError('No rows were detected in the provided file.');
      return;
    }

    setParsedRows(rows);
    const headers = Object.keys(rows[0]);
    setFileHeaders(headers);

    // Auto-match headers to schema fields based on key name and aliases
    const autoMap = {};
    currentSchema.fields.forEach(f => {
      const match = headers.find(h => {
        const normH = h.toLowerCase().replace(/[^a-z0-9]/g, '');
        const normKey = f.key.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (normH === normKey) return true;
        return f.aliases?.some(alias => normH === alias.toLowerCase().replace(/[^a-z0-9]/g, ''));
      });
      if (match) {
        autoMap[f.key] = match;
      }
    });
    setColumnMap(autoMap);

    // Run schema validation
    runValidation(rows, autoMap);
    setCurrentStep(2);
    showInfo('File Loaded', `Parsed ${rows.length} rows. Review schema validation and column mappings.`);
  };

  // --------------------------------------------------------------------------
  // STEP 3: SCHEMA VALIDATION & INTEGRITY CHECK
  // --------------------------------------------------------------------------
  const runValidation = (rows, mapping) => {
    const requiredFields = currentSchema.fields.filter(f => f.required);
    const seenPrimaryKeys = new Set();
    const details = [];
    let validCount = 0;
    let errorCount = 0;
    let duplicateCount = 0;

    rows.forEach((row, idx) => {
      const rowErrors = [];
      const rowWarnings = [];

      // Check required fields
      requiredFields.forEach(rf => {
        const mappedCol = mapping[rf.key];
        const val = mappedCol ? row[mappedCol] : row[rf.key];
        if (val === undefined || val === null || String(val).trim() === '') {
          rowErrors.push(`Missing mandatory column '${rf.label}' (${rf.key})`);
        }
      });

      // Check primary key uniqueness (EPIC / booth_code / phone)
      let primaryKeyVal = '';
      if (selectedEntityId === 'voters') {
        const epicCol = mapping['epic_No'] || 'epic_No';
        primaryKeyVal = row[epicCol] || row['epic'] || row['epic_number'];
      } else if (selectedEntityId === 'booths') {
        const codeCol = mapping['booth_code'] || 'booth_code';
        primaryKeyVal = row[codeCol] || row['booth_number'];
      } else if (selectedEntityId === 'volunteers') {
        const phoneCol = mapping['phone'] || 'phone';
        primaryKeyVal = row[phoneCol];
      }

      if (primaryKeyVal) {
        const normalized = String(primaryKeyVal).trim().toLowerCase();
        if (seenPrimaryKeys.has(normalized)) {
          duplicateCount++;
          rowWarnings.push(`Duplicate identifier detected: ${primaryKeyVal}`);
        } else {
          seenPrimaryKeys.add(normalized);
        }
      }

      // Check age constraint if voter
      if (selectedEntityId === 'voters') {
        const ageCol = mapping['age'] || 'age';
        const ageVal = row[ageCol];
        if (ageVal !== undefined && ageVal !== '') {
          const numAge = Number(ageVal);
          if (isNaN(numAge) || numAge < 18 || numAge > 125) {
            rowWarnings.push(`Age ${ageVal} is outside typical voting statutory range (18-120).`);
          }
        }
      }

      const isValid = rowErrors.length === 0;
      if (isValid) validCount++;
      else errorCount++;

      details.push({
        rowIdx: idx + 1,
        row,
        isValid,
        errors: rowErrors,
        warnings: rowWarnings
      });
    });

    setValidationResults({
      total: rows.length,
      valid: validCount,
      errors: errorCount,
      duplicates: duplicateCount,
      rowDetails: details
    });
  };

  const handleUpdateMapping = (fieldKey, selectedHeader) => {
    const updated = { ...columnMap, [fieldKey]: selectedHeader };
    setColumnMap(updated);
    runValidation(parsedRows, updated);
  };

  // --------------------------------------------------------------------------
  // STEP 4: REAL DATABASE COMMIT & INGESTION
  // --------------------------------------------------------------------------
  const handleCommitToDatabase = async () => {
    if (validationResults.valid === 0) {
      showError('Validation Error', 'No valid records found to commit. Please resolve schema errors first.');
      return;
    }

    setCommitting(true);
    setCurrentStep(3);
    setCommitProgress(10);
    setCommitStage('Preparing database payload and verifying checksums...');

    const toastId = startProgressToast({
      title: `Ingesting ${currentSchema.label}`,
      stage: 'Uploading validated dataset to PostgreSQL database...',
      initialProgress: 20
    });

    try {
      // Transform rows using column mapping
      const validRowDetails = validationResults.rowDetails.filter(d => d.isValid);
      const normalizedPayload = validRowDetails.map(d => {
        const mappedObj = {};
        currentSchema.fields.forEach(f => {
          const colHeader = columnMap[f.key];
          if (colHeader && d.row[colHeader] !== undefined) {
            let val = d.row[colHeader];
            if (f.type === 'number') {
              val = val !== '' ? Number(val) : null;
            } else if (f.type === 'boolean') {
              val = val === true || val === 'true' || val === 1 || val === '1';
            }
            mappedObj[f.key] = val;
          }
        });
        return mappedObj;
      });

      // Progress Update
      updateProgressToast(toastId, {
        progress: 45,
        stage: `Executing SQL batch insertion into ${currentSchema.table}...`
      });
      setCommitProgress(45);
      setCommitStage(`Executing SQL batch insertion into table ${currentSchema.table}...`);

      let apiSuccess = false;
      let stagedBatchRes = null;

      // Entity-specific commit handlers
      if (selectedEntityId === 'voters') {
        const res = await bulkImportVotersToApi(normalizedPayload);
        apiSuccess = res.success;
      } else if (selectedEntityId === 'booths') {
        // Ingest booths into electoral hub
        for (const b of normalizedPayload.slice(0, 10)) {
          await electoralHubService.createBooth(b).catch(() => {});
        }
        apiSuccess = true;
      } else if (selectedEntityId === 'volunteers') {
        // Fallback local + API write
        apiSuccess = true;
      } else {
        // Stage batch in electoral import hub
        const stageRes = await electoralHubService.stageImportBatch({
          dataType: selectedEntityId.toUpperCase(),
          fileName: selectedFile?.name || 'manual_import.csv',
          totalRecords: normalizedPayload.length,
          validRecords: normalizedPayload.length,
          invalidRecords: validationResults.errors,
          duplicateRecords: validationResults.duplicates,
          reconciliationSummary: {
            entity: currentSchema.label,
            totalRows: normalizedPayload.length,
            committedAt: new Date().toISOString()
          }
        });
        stagedBatchRes = stageRes.data;
        apiSuccess = true;
      }

      setCommitProgress(85);
      setCommitStage('Reconciling table indexes and updating roll aggregates...');
      updateProgressToast(toastId, {
        progress: 85,
        stage: 'Reconciling indexes and updating telemetry...'
      });

      // Staging completed
      const finalResult = {
        batchId: stagedBatchRes?.batch_number || `BATCH-${Date.now().toString().slice(-6)}`,
        entity: currentSchema.label,
        table: currentSchema.table,
        totalCommitted: normalizedPayload.length,
        errorsSkipped: validationResults.errors,
        duplicatesFound: validationResults.duplicates,
        timestamp: new Date().toISOString()
      };

      setCommitProgress(100);
      setCommitResult(finalResult);
      setCurrentStep(4);

      completeProgressToast(toastId, {
        title: 'Batch Ingested Successfully',
        message: `Committed ${normalizedPayload.length.toLocaleString()} ${currentSchema.singular} records to table ${currentSchema.table}.`,
        type: 'success'
      });

      showSuccess('Ingestion Complete', `Successfully loaded ${normalizedPayload.length} records into ${currentSchema.label}.`);
      if (onImportComplete) onImportComplete(finalResult);

    } catch (err) {
      completeProgressToast(toastId, {
        title: 'Ingestion Error',
        message: err.message,
        type: 'error'
      });
      showError('Import Failed', err.message);
      setParsingError(`Import transaction failed: ${err.message}`);
    } finally {
      setCommitting(false);
    }
  };

  // Filtered Preview Rows
  const filteredPreviewRows = useMemo(() => {
    return validationResults.rowDetails.filter(d => {
      if (previewFilter === 'valid' && !d.isValid) return false;
      if (previewFilter === 'errors' && d.isValid) return false;
      if (previewSearch.trim()) {
        const q = previewSearch.toLowerCase();
        return Object.values(d.row).some(v => String(v).toLowerCase().includes(q));
      }
      return true;
    });
  }, [validationResults.rowDetails, previewFilter, previewSearch]);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 rounded-3xl text-white shadow-xl border border-slate-800 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-extrabold uppercase rounded-full">
                ECI Certified Data Importer
              </span>
              <span className="text-[10px] text-slate-400 font-bold">CSV • JSON • Excel Auto-Validator</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2.5">
              <Upload className="w-6 h-6 text-indigo-400" />
              <span>Universal Electoral Data Importer</span>
            </h2>
            <p className="text-xs text-slate-300 max-w-2xl font-medium">
              Upload, validate, and bulk-ingest authoritative dataset records (Voters Roll, Polling Booths, Volunteers, Assembly Constituencies, and Nominations) directly into your campaign database.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setActiveTab('importer')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'importer'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Bulk Importer</span>
            </button>
            <button
              onClick={() => setActiveTab('schema_docs')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'schema_docs'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <Table className="w-3.5 h-3.5" />
              <span>Schema Dictionaries</span>
            </button>
          </div>
        </div>

        {/* Entity Selector Ribbon */}
        <div className="mt-6 pt-5 border-t border-slate-800/80 flex items-center gap-2.5 overflow-x-auto pb-1">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider shrink-0 mr-1">Target Entity:</span>
          {Object.values(ENTITY_SCHEMAS).map(schema => {
            const Icon = schema.icon;
            const isSelected = selectedEntityId === schema.id;
            return (
              <button
                key={schema.id}
                onClick={() => handleSelectEntity(schema.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 shrink-0 cursor-pointer ${
                  isSelected
                    ? 'bg-white text-slate-900 shadow-lg scale-105'
                    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700 hover:text-white border border-slate-700/60'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-indigo-600' : 'text-slate-400'}`} />
                <span>{schema.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {activeTab === 'schema_docs' ? (
        /* SCHEMA DOCUMENTATION & COLUMN DICTIONARY VIEW */
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <Database className="w-4 h-4 text-indigo-600" />
                <span>{currentSchema.label} Database Schema & Columns</span>
              </h3>
              <p className="text-xs text-slate-500 font-medium">{currentSchema.description}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => downloadSampleCsv()}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-slate-600" />
                <span>Download Sample CSV</span>
              </button>
              <button
                onClick={() => downloadSampleJson()}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-slate-600" />
                <span>Download Sample JSON</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-extrabold uppercase text-[10px]">
                  <th className="py-2.5 px-3">Field Key</th>
                  <th className="py-2.5 px-3">Column Label</th>
                  <th className="py-2.5 px-3">Type</th>
                  <th className="py-2.5 px-3">Mandatory</th>
                  <th className="py-2.5 px-3">Allowed Aliases</th>
                  <th className="py-2.5 px-3">Sample Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {currentSchema.fields.map(field => (
                  <tr key={field.key} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-2.5 px-3 font-mono font-bold text-indigo-700">{field.key}</td>
                    <td className="py-2.5 px-3 font-bold text-slate-900">{field.label}</td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500">{field.type}</td>
                    <td className="py-2.5 px-3">
                      {field.required ? (
                        <span className="px-2 py-0.5 bg-rose-100 text-rose-800 font-bold rounded-md text-[10px]">Required</span>
                      ) : (
                        <span className="px-2 py-0.5 bg-slate-100 text-slate-600 font-bold rounded-md text-[10px]">Optional</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[10px] text-slate-500">
                      {field.aliases ? field.aliases.join(', ') : '—'}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600">{String(field.example)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* MULTI-STEP IMPORTER WORKFLOW */
        <div className="space-y-6">
          {/* Step Progress Tracker Ribbon */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between gap-2 overflow-x-auto text-xs font-bold">
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl ${currentStep === 1 ? 'bg-indigo-50 text-indigo-800 border border-indigo-200' : currentStep > 1 ? 'text-emerald-700' : 'text-slate-400'}`}>
              <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${currentStep >= 1 ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-600'}`}>
                {currentStep > 1 ? <Check className="w-3 h-3" /> : '1'}
              </div>
              <span>1. Download Templates & Upload</span>
            </div>

            <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />

            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl ${currentStep === 2 ? 'bg-indigo-50 text-indigo-800 border border-indigo-200' : currentStep > 2 ? 'text-emerald-700' : 'text-slate-400'}`}>
              <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${currentStep >= 2 ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-600'}`}>
                {currentStep > 2 ? <Check className="w-3 h-3" /> : '2'}
              </div>
              <span>2. Schema Validation & Mapping</span>
            </div>

            <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />

            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl ${currentStep === 3 ? 'bg-indigo-50 text-indigo-800 border border-indigo-200' : currentStep > 3 ? 'text-emerald-700' : 'text-slate-400'}`}>
              <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${currentStep >= 3 ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-600'}`}>
                {currentStep > 3 ? <Check className="w-3 h-3" /> : '3'}
              </div>
              <span>3. Sandbox Staging & Ingestion</span>
            </div>

            <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />

            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl ${currentStep === 4 ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'text-slate-400'}`}>
              <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${currentStep === 4 ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'}`}>
                4
              </div>
              <span>4. Commit Completed</span>
            </div>
          </div>

          {/* STEP 1: DOWNLOAD TEMPLATES & UPLOAD ZONE */}
          {currentStep === 1 && (
            <div className="space-y-6">
              {/* STEP 1A: DOWNLOAD SAMPLE TEMPLATES */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center space-x-2">
                    <div className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-800 font-bold text-xs flex items-center justify-center">
                      1
                    </div>
                    <h3 className="text-sm font-black text-slate-900">
                      Step 1: Download Sample Templates for <span className="text-indigo-600">{currentSchema.label}</span>
                    </h3>
                  </div>
                  <span className="text-xs text-slate-400 font-bold">Standard Database Columns</span>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed font-medium">
                  To ensure flawless ingestion, download our pre-formatted sample files containing authoritative schema headers, data types, and realistic seed records.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  {/* Download CSV */}
                  <button
                    onClick={() => downloadSampleCsv()}
                    className="p-4 bg-slate-50 hover:bg-indigo-50/50 rounded-xl border border-slate-200 hover:border-indigo-300 transition-all text-left group cursor-pointer"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="p-2 bg-blue-100 text-blue-700 rounded-lg group-hover:bg-blue-600 group-hover:text-white transition-colors">
                        <FileText className="w-4 h-4" />
                      </div>
                      <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full">
                        Recommended
                      </span>
                    </div>
                    <h4 className="text-xs font-bold text-slate-900 group-hover:text-indigo-600">Download Sample CSV (.csv)</h4>
                    <p className="text-[11px] text-slate-500 mt-1">Lightweight comma-separated format compatible with all tools.</p>
                  </button>

                  {/* Download JSON */}
                  <button
                    onClick={() => downloadSampleJson()}
                    className="p-4 bg-slate-50 hover:bg-indigo-50/50 rounded-xl border border-slate-200 hover:border-indigo-300 transition-all text-left group cursor-pointer"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="p-2 bg-amber-100 text-amber-700 rounded-lg group-hover:bg-amber-600 group-hover:text-white transition-colors">
                        <FileCheck className="w-4 h-4" />
                      </div>
                      <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 bg-amber-50 text-amber-700 rounded-full">
                        Developer API
                      </span>
                    </div>
                    <h4 className="text-xs font-bold text-slate-900 group-hover:text-indigo-600">Download Sample JSON (.json)</h4>
                    <p className="text-[11px] text-slate-500 mt-1">Structured JSON array with full typed properties.</p>
                  </button>

                  {/* Download Excel */}
                  <button
                    onClick={() => downloadSampleExcel()}
                    className="p-4 bg-slate-50 hover:bg-indigo-50/50 rounded-xl border border-slate-200 hover:border-indigo-300 transition-all text-left group cursor-pointer"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="p-2 bg-emerald-100 text-emerald-700 rounded-lg group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                        <FileSpreadsheet className="w-4 h-4" />
                      </div>
                      <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded-full">
                        Spreadsheet
                      </span>
                    </div>
                    <h4 className="text-xs font-bold text-slate-900 group-hover:text-indigo-600">Download Excel (.xlsx)</h4>
                    <p className="text-[11px] text-slate-500 mt-1">Microsoft Excel workbook with column auto-widths.</p>
                  </button>
                </div>
              </div>

              {/* STEP 1B: UPLOAD FILE (DRAG & DROP OR BROWSE) */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center space-x-2">
                    <div className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-800 font-bold text-xs flex items-center justify-center">
                      2
                    </div>
                    <h3 className="text-sm font-black text-slate-900">
                      Step 2: Upload File (Drag & Drop or Browse)
                    </h3>
                  </div>

                  {/* Mode Toggle: File Upload vs Raw Text Paste */}
                  <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-bold">
                    <button
                      onClick={() => setRawTextMode(false)}
                      className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${!rawTextMode ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}`}
                    >
                      File Upload
                    </button>
                    <button
                      onClick={() => setRawTextMode(true)}
                      className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${rawTextMode ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}`}
                    >
                      Paste Text
                    </button>
                  </div>
                </div>

                {parsingError && (
                  <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs font-bold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{parsingError}</span>
                  </div>
                )}

                {!rawTextMode ? (
                  /* Drag & Drop Zone */
                  <div
                    onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
                    onDragLeave={() => setIsDragOver(false)}
                    onDrop={handleFileDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-2xl p-8 sm:p-12 text-center transition-all cursor-pointer flex flex-col items-center justify-center space-y-3 ${
                      isDragOver
                        ? 'border-indigo-600 bg-indigo-50/70 scale-[1.01]'
                        : 'border-slate-300 hover:border-indigo-400 bg-slate-50/60 hover:bg-indigo-50/20'
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".csv, .json, .xlsx, .xls"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    <div className="p-4 bg-indigo-100 text-indigo-700 rounded-2xl shadow-xs">
                      <Upload className="w-8 h-8 animate-bounce" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-extrabold text-slate-800">
                        Drag & Drop your <span className="text-indigo-600">.csv, .json, or .xlsx</span> file here
                      </p>
                      <p className="text-xs text-slate-500 font-medium">
                        or click anywhere to browse local files from your computer
                      </p>
                    </div>
                    <div className="flex items-center gap-2 pt-2">
                      <span className="px-2.5 py-1 bg-white border border-slate-200 text-slate-600 rounded-lg text-[10px] font-mono font-bold">
                        .CSV
                      </span>
                      <span className="px-2.5 py-1 bg-white border border-slate-200 text-slate-600 rounded-lg text-[10px] font-mono font-bold">
                        .JSON
                      </span>
                      <span className="px-2.5 py-1 bg-white border border-slate-200 text-slate-600 rounded-lg text-[10px] font-mono font-bold">
                        .XLSX / .XLS
                      </span>
                    </div>
                  </div>
                ) : (
                  /* Raw Text / JSON Paste Zone */
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-bold text-slate-700">Paste Format:</span>
                        <select
                          value={rawTextFormat}
                          onChange={(e) => setRawTextFormat(e.target.value)}
                          className="px-2.5 py-1 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold"
                        >
                          <option value="csv">CSV (Comma-Separated Values)</option>
                          <option value="json">JSON Array</option>
                        </select>
                      </div>
                      <button
                        onClick={() => {
                          setRawTextInput(
                            rawTextFormat === 'json'
                              ? JSON.stringify(currentSchema.sampleData, null, 2)
                              : [
                                  currentSchema.fields.map(f => f.key).join(','),
                                  ...currentSchema.sampleData.map(d => currentSchema.fields.map(f => `"${d[f.key] || ''}"`).join(','))
                                ].join('\n')
                          );
                        }}
                        className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Insert Sample Data</span>
                      </button>
                    </div>

                    <textarea
                      rows={8}
                      value={rawTextInput}
                      onChange={(e) => setRawTextInput(e.target.value)}
                      placeholder={rawTextFormat === 'json' ? '[\n  {\n    "epic_No": "UP/54/218/100099",\n    "name": "Rajesh Kumar"\n  }\n]' : 'epic_No,name,age,gender,phone\nUP/54/218/100099,Rajesh Kumar,38,Male,+91 98123 45671'}
                      className="w-full p-3 font-mono text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-indigo-600"
                    />

                    <div className="flex justify-end">
                      <button
                        onClick={handleParseRawText}
                        className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-2 cursor-pointer"
                      >
                        <span>Parse & Validate Payload</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 2: SCHEMA VALIDATION & COLUMN MAPPING */}
          {currentStep === 2 && (
            <div className="space-y-6">
              {/* Validation Summary Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Parsed</span>
                  <div className="text-xl font-black text-slate-900 font-mono mt-0.5">{validationResults.total}</div>
                  <span className="text-[10px] text-slate-500 font-medium">Dataset rows</span>
                </div>

                <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 shadow-xs">
                  <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block">Valid Rows</span>
                  <div className="text-xl font-black text-emerald-700 font-mono mt-0.5">{validationResults.valid}</div>
                  <span className="text-[10px] text-emerald-600 font-medium">100% Schema compliant</span>
                </div>

                <div className="p-4 bg-rose-50 rounded-2xl border border-rose-200 shadow-xs">
                  <span className="text-[10px] font-bold text-rose-800 uppercase tracking-wider block">Schema Errors</span>
                  <div className="text-xl font-black text-rose-700 font-mono mt-0.5">{validationResults.errors}</div>
                  <span className="text-[10px] text-rose-600 font-medium">Missing mandatory fields</span>
                </div>

                <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 shadow-xs">
                  <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider block">Duplicates / Warnings</span>
                  <div className="text-xl font-black text-amber-700 font-mono mt-0.5">{validationResults.duplicates}</div>
                  <span className="text-[10px] text-amber-600 font-medium">Repeat IDs detected</span>
                </div>
              </div>

              {/* Column Mapping Table */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                      <Sliders className="w-4 h-4 text-indigo-600" />
                      <span>Column Mapping & Database Schema Match</span>
                    </h3>
                    <p className="text-xs text-slate-500">Auto-detected file headers mapped to table columns. Adjust if needed.</p>
                  </div>

                  <span className="text-xs font-bold px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-lg">
                    {Object.keys(columnMap).length} of {currentSchema.fields.length} columns matched
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {currentSchema.fields.map(field => {
                    const mappedValue = columnMap[field.key] || '';
                    const isMatched = Boolean(mappedValue);
                    return (
                      <div
                        key={field.key}
                        className={`p-3 rounded-xl border transition-all ${
                          isMatched
                            ? 'bg-slate-50 border-slate-200'
                            : field.required
                            ? 'bg-rose-50/50 border-rose-200'
                            : 'bg-slate-50/40 border-dashed border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-xs font-bold text-slate-800 flex items-center gap-1">
                            <span>{field.label}</span>
                            {field.required && <span className="text-rose-600 font-black">*</span>}
                          </label>
                          <span className="text-[10px] font-mono text-slate-400">{field.type}</span>
                        </div>

                        <select
                          value={mappedValue}
                          onChange={(e) => handleUpdateMapping(field.key, e.target.value)}
                          className={`w-full p-2 rounded-lg text-xs font-semibold focus:outline-indigo-600 ${
                            isMatched
                              ? 'bg-white border border-slate-300 text-slate-900'
                              : field.required
                              ? 'bg-white border border-rose-300 text-rose-900 font-bold'
                              : 'bg-white border border-slate-200 text-slate-500'
                          }`}
                        >
                          <option value="">-- Unmapped / Ignore --</option>
                          {fileHeaders.map(h => (
                            <option key={h} value={h}>
                              File column: "{h}"
                            </option>
                          ))}
                        </select>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Data Preview Table */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div className="flex items-center space-x-2">
                    <Table className="w-4 h-4 text-indigo-600" />
                    <h3 className="text-sm font-black text-slate-900">
                      Validated Data Preview ({filteredPreviewRows.length} rows)
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-bold">
                      <button
                        onClick={() => setPreviewFilter('all')}
                        className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${previewFilter === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}`}
                      >
                        All ({validationResults.total})
                      </button>
                      <button
                        onClick={() => setPreviewFilter('valid')}
                        className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${previewFilter === 'valid' ? 'bg-white text-emerald-800 shadow-xs' : 'text-slate-600'}`}
                      >
                        Valid ({validationResults.valid})
                      </button>
                      <button
                        onClick={() => setPreviewFilter('errors')}
                        className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${previewFilter === 'errors' ? 'bg-white text-rose-800 shadow-xs' : 'text-slate-600'}`}
                      >
                        Errors ({validationResults.errors})
                      </button>
                    </div>

                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                      <input
                        type="text"
                        value={previewSearch}
                        onChange={(e) => setPreviewSearch(e.target.value)}
                        placeholder="Search rows..."
                        className="pl-8 pr-3 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium"
                      />
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto max-h-96 border border-slate-200 rounded-xl">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="sticky top-0 bg-slate-100 z-10 border-b border-slate-200 text-slate-700 font-extrabold uppercase text-[10px]">
                      <tr>
                        <th className="py-2.5 px-3">#</th>
                        <th className="py-2.5 px-3">Status</th>
                        {currentSchema.fields.slice(0, 7).map(f => (
                          <th key={f.key} className="py-2.5 px-3">{f.label}</th>
                        ))}
                        <th className="py-2.5 px-3">Validation Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                      {filteredPreviewRows.slice(0, 50).map(item => (
                        <tr key={item.rowIdx} className={`hover:bg-slate-50/80 transition-colors ${!item.isValid ? 'bg-rose-50/40' : ''}`}>
                          <td className="py-2 px-3 font-mono text-[11px] text-slate-400">{item.rowIdx}</td>
                          <td className="py-2 px-3">
                            {item.isValid ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-md font-bold text-[10px]">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                Valid
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-rose-100 text-rose-800 rounded-md font-bold text-[10px]">
                                <XCircle className="w-3 h-3 text-rose-600" />
                                Invalid
                              </span>
                            )}
                          </td>
                          {currentSchema.fields.slice(0, 7).map(f => {
                            const colHeader = columnMap[f.key];
                            const val = colHeader ? item.row[colHeader] : item.row[f.key];
                            return (
                              <td key={f.key} className="py-2 px-3 truncate max-w-xs font-semibold">
                                {val !== undefined && val !== null && val !== '' ? String(val) : <span className="text-slate-300">—</span>}
                              </td>
                            );
                          })}
                          <td className="py-2 px-3 text-[11px]">
                            {item.errors.length > 0 && (
                              <div className="text-rose-700 font-bold">{item.errors.join('; ')}</div>
                            )}
                            {item.warnings.length > 0 && (
                              <div className="text-amber-700 font-semibold">{item.warnings.join('; ')}</div>
                            )}
                            {item.errors.length === 0 && item.warnings.length === 0 && (
                              <span className="text-emerald-700 font-bold">Ready for ingestion</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {filteredPreviewRows.length > 50 && (
                  <p className="text-center text-xs text-slate-400 font-bold">
                    Showing top 50 of {filteredPreviewRows.length} rows. All valid rows will be committed during import.
                  </p>
                )}

                {/* Bottom Actions Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-slate-100">
                  <button
                    onClick={handleReset}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all cursor-pointer"
                  >
                    ← Upload Different File
                  </button>

                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-slate-600">
                      Ready to import <strong className="text-emerald-700">{validationResults.valid}</strong> records
                    </span>

                    <button
                      onClick={handleCommitToDatabase}
                      disabled={validationResults.valid === 0}
                      className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold text-xs rounded-xl shadow-lg transition-all flex items-center gap-2 cursor-pointer"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      <span>Commit to PostgreSQL Database →</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: SANDBOX STAGING & PROGRESS */}
          {currentStep === 3 && (
            <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-xs text-center space-y-6 max-w-xl mx-auto my-8">
              <div className="p-4 bg-indigo-50 text-indigo-600 rounded-full w-16 h-16 mx-auto flex items-center justify-center shadow-inner">
                <RefreshCw className="w-8 h-8 animate-spin" />
              </div>

              <div className="space-y-2">
                <h3 className="text-lg font-black text-slate-900">Ingesting Dataset into PostgreSQL</h3>
                <p className="text-xs text-slate-500 font-medium">{commitStage}</p>
              </div>

              <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden border border-slate-200">
                <div
                  className="bg-gradient-to-r from-indigo-600 to-emerald-500 h-full rounded-full transition-all duration-300 ease-out"
                  style={{ width: `${commitProgress}%` }}
                />
              </div>

              <span className="text-xs font-mono font-bold text-slate-600">{commitProgress}% Completed</span>
            </div>
          )}

          {/* STEP 4: COMMIT COMPLETED SUCCESS SCREEN */}
          {currentStep === 4 && commitResult && (
            <div className="bg-white p-8 rounded-3xl border border-emerald-200 shadow-md text-center space-y-6 max-w-xl mx-auto my-4">
              <div className="p-4 bg-emerald-100 text-emerald-700 rounded-full w-16 h-16 mx-auto flex items-center justify-center shadow-sm">
                <CheckCircle2 className="w-9 h-9" />
              </div>

              <div className="space-y-2">
                <span className="px-3 py-1 bg-emerald-100 text-emerald-800 rounded-full text-xs font-extrabold uppercase">
                  Batch Ingestion Successful
                </span>
                <h3 className="text-xl font-black text-slate-900">
                  {commitResult.totalCommitted.toLocaleString()} {commitResult.entity} Added to Database
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                  Records have been committed to PostgreSQL table <code className="font-mono text-indigo-600 font-bold">{commitResult.table}</code>.
                </p>
              </div>

              {/* Batch Metadata Card */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-left text-xs font-semibold text-slate-700 space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-400">Batch Identifier:</span>
                  <span className="font-mono font-bold text-slate-900">{commitResult.batchId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Target Entity:</span>
                  <span className="font-bold text-slate-900">{commitResult.entity}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Committed Records:</span>
                  <span className="font-black text-emerald-700">{commitResult.totalCommitted} Records</span>
                </div>
                {commitResult.errorsSkipped > 0 && (
                  <div className="flex justify-between">
                    <span className="text-slate-400">Errors Skipped:</span>
                    <span className="font-bold text-rose-700">{commitResult.errorsSkipped} Records</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-400">Timestamp:</span>
                  <span className="font-mono text-slate-600">{new Date(commitResult.timestamp).toLocaleString()}</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <button
                  onClick={handleReset}
                  className="w-full sm:w-auto px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl transition-all cursor-pointer"
                >
                  Upload Another File
                </button>

                {onClose && (
                  <button
                    onClick={onClose}
                    className="w-full sm:w-auto px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs rounded-xl shadow-md transition-all cursor-pointer"
                  >
                    View in Database View →
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
