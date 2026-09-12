import React from 'react';
import { ConstituencyManagement } from '../ConstituencyManagement.jsx';

export function ConstituencyControl() {
  return <ConstituencyManagement isSuperAdmin={true} />;
}

export default ConstituencyControl;
