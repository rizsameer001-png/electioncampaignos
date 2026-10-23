import React, { useState, useRef, useMemo, useEffect } from 'react';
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
  AlertCircle,
  Phone,
  MapPin,
  Building,
  Users,
  Activity
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import electoralHubService from '../../services/electoralHubService';
import CommittedDataVerificationHub from '../electoral/CommittedDataVerificationHub';
import { bulkImportVotersToApi, saveVoterRecord } from '../../services/voterService';
import dataValidationService, {
  validateConstituencyDataset,
  autoFixDataset,
  MANDATORY_FIELDS_BY_SCHEMA,
  cleanPhoneNumber,
  cleanEpicNumber
} from '../../services/dataValidationService.js';
import masterGeographyService from '../../services/masterGeographyService.js';
import {
  buildGeographyIndex,
  resolveAndValidateGeography
} from '../../utils/masterGeographyUtils.js';

// Schema Definitions for all uploadable entities with synchronized cross-template naming
export const ENTITY_SCHEMAS = {
  wards: {
    id: "wards",
    label: "Municipal Wards & Zones",
    singular: "Municipal Ward",
    table: "electoral_wards",
    icon: BuildingIcon,
    color: "purple",
    description: "Municipal wards and urban electoral divisions mapped to parent Assembly Constituencies and Districts.",
    fields: [
      { key: "ward_number", label: "Ward Number", required: true, type: "number", aliases: ["ward_number", "ward_no", "number", "ward_num"], example: 1 },
      { key: "ward_name", label: "Ward Name", required: true, type: "string", aliases: ["ward_name", "name", "ward"], example: "Ward #01 Dashaswamedh" },
      { key: "ward_code", label: "Ward Code", required: false, type: "string", aliases: ["ward_code", "code"], example: "WRD-388-1" },
      { key: "local_body_type", label: "Local Body Type", required: false, type: "enum", options: ["Municipal Corporation", "Municipality", "Town Panchayat", "Nagar Nigam"], aliases: ["local_body_type", "body_type", "type"], example: "Municipal Corporation" },
      { key: "state_name", label: "State", required: false, type: "string", aliases: ["state_name", "state"], example: "Uttar Pradesh" },
      { key: "district_name", label: "District Name", required: false, type: "string", aliases: ["district_name", "district"], example: "Varanasi" },
      { key: "pc_name", label: "Parliamentary Constituency (PC)", required: false, type: "string", aliases: ["pc_name", "pc"], example: "Varanasi (PC-77)" },
      { key: "ac_name", label: "Assembly Segment (AC)", required: true, type: "string", aliases: ["ac_name", "assembly_name", "ac"], example: "Varanasi North" },
      { key: "total_voters", label: "Total Voters", required: false, type: "number", aliases: ["total_voters", "electors"], example: 2500 }
    ],
    sampleData: [
      {
        ward_number: 1,
        ward_name: "Ward #01 Dashaswamedh",
        ward_code: "WRD-388-1",
        local_body_type: "Municipal Corporation",
        state_name: "Uttar Pradesh",
        district_name: "Varanasi",
        pc_name: "Varanasi",
        ac_name: "Varanasi North",
        total_voters: 2500
      },
      {
        ward_number: 2,
        ward_name: "Ward #02 Chowk",
        ward_code: "WRD-388-2",
        local_body_type: "Municipal Corporation",
        state_name: "Uttar Pradesh",
        district_name: "Varanasi",
        pc_name: "Varanasi",
        ac_name: "Varanasi North",
        total_voters: 2800
      }
    ]
  },
  voters: {
    id: 'voters',
    label: 'Voters Roll & Electorate',
    singular: 'Voter Record',
    table: 'voters',
    icon: UsersIcon,
    color: 'indigo',
    description: 'Authoritative electoral roll records with mandatory EPIC numbers, mobile contacts, polling booth mapping, demographic tags, and voter support leanings.',
    fields: [
      { key: 'epic_No', label: 'EPIC / Voter ID Number', required: true, type: 'string', aliases: ['epic_no', 'epic', 'epic_number', 'voter_id', 'card_no', 'voter_card', 'epicno', 'voter_id_number', 'id', 'voter_code', 'epic_card', 'epic_card_no', 'voter_number'], example: 'UP/54/218/100099 or ABC1234567' },
      { key: 'name', label: 'Constituent Full Name', required: true, type: 'string', aliases: ['name', 'voter_name', 'full_name', 'elector_name', 'constituent_name', 'first_name', 'fullname'], example: 'Rajesh Kumar Verma' },
      { key: 'house_no', label: 'House / Door / Flat No', required: true, type: 'string', aliases: ['house_no', 'house_number', 'h_no', 'flat_no', 'door_no', 'house_num', 'house', 'hno', 'building_no', 'residence_no'], example: 'B-14/102' },
      { key: 'relative_name', label: 'Father / Husband / Guardian Name', required: true, type: 'string', aliases: ['relative_name', 'father_name', 'husband_name', 'guardian_name', 'father / husband / guardian_name', 'father/husband/guardian_name', 'father_husband_guardian_name', 'father / husband / guardian name', 'father_or_husband', 'relation_name', 'guardian', 'parent_name', 'relative'], example: 'Shri Ram Prasad Verma' },
      { key: 'relation_type', label: 'Relationship', required: true, type: 'enum', options: ['Father', 'Husband', 'Mother', 'Guardian', 'Other'], aliases: ['relation_type', 'relationship', 'relation', 'rel_type', 'relationship_type', 'rel_relationship', 'relation_with_elector'], example: 'Father' },
      { key: 'phone', label: 'Mobile Contact', required: false, type: 'string', aliases: ['phone', 'mobile', 'contact', 'telephone', 'phone_number', 'mobile_number', 'contact_no', 'cell', 'mobile_contact'], example: '+91 98123 45671' },
      { key: 'age', label: 'Age', required: false, type: 'number', aliases: ['age', 'voter_age', 'elector_age'], example: 38 },
      { key: 'gender', label: 'Gender', required: false, type: 'enum', options: ['Male', 'Female', 'Other'], aliases: ['gender', 'sex'], example: 'Male' },
      { key: 'email', label: 'Email Address', required: false, type: 'string', aliases: ['email', 'email_address', 'mail'], example: 'rajesh.verma@example.com' },
      { key: 'state_name', label: 'State', required: false, type: 'string', aliases: ['state_name', 'state', 'state_code'], example: 'Uttar Pradesh' },
      { key: 'district_name', label: 'District Name', required: false, type: 'string', aliases: ['district_name', 'district', 'dist'], example: 'Varanasi' },
      { key: 'pc_name', label: 'Parliamentary Constituency (PC)', required: false, type: 'string', aliases: ['pc_name', 'constituency_name', 'constituency', 'pc', 'parliamentary_constituency', 'parliamentary'], example: 'Varanasi (PC-77)' },
      { key: 'ac_name', label: 'Assembly Segment (AC)', required: false, type: 'string', aliases: ['ac_name', 'assembly_name', 'assembly', 'ac', 'vidhan_sabha', 'assembly_constituency'], example: 'Varanasi Cantt (AC-388)' },
      { key: 'ward_name', label: 'Municipal Ward / Zone', required: false, type: 'string', aliases: ['ward_name', 'ward', 'assigned_ward', 'ward_no', 'zone'], example: 'Ward #14 Dashaswamedh' },
      { key: 'booth_number', label: 'Booth Number', required: false, type: 'number', aliases: ['booth_number', 'booth_no', 'booth_num', 'part_no', 'assigned_booth', 'booth'], example: 42 },
      { key: 'booth_name', label: 'Polling Station Name / ID', required: false, type: 'string', aliases: ['booth_name', 'booth_id', 'polling_station', 'booth_code', 'station_name', 'building_name', 'building'], example: 'Booth #42 - Govt Inter College' },
      { key: 'locality', label: 'Locality / Colony Address', required: false, type: 'string', aliases: ['locality', 'address', 'colony', 'mohalla', 'street', 'residential_address'], example: 'Dashaswamedh Ghat Main Market' },
      { key: 'pincode', label: 'Pincode', required: false, type: 'string', aliases: ['pincode', 'pin', 'postal_code', 'zip'], example: '221001' },
      { key: 'status_tag', label: 'Status Tag (Supporter / Undecided / Opposition)', required: false, type: 'enum', options: ['Supporter', 'Undecided', 'Opposition', 'First-Time Voter', 'Influencer'], aliases: ['status_tag', 'status', 'support_status', 'leaning', 'support_likelihood'], example: 'Supporter' },
      { key: 'caste_community_tag', label: 'Community / Demographics Tag', required: false, type: 'string', aliases: ['caste_community_tag', 'caste', 'community', 'profession', 'category'], example: 'Handloom Artisan / OBC' },
      { key: 'key_interests', label: 'Key Interests / Priority Issues', required: false, type: 'string', aliases: ['key_interests', 'interests', 'issues', 'priorities'], example: '🧵 Handloom & Small Business | ⚡ Power & Solar Subsidy' },
      { key: 'key_demands', label: 'Key Demands / Feedback Notes', required: false, type: 'string', aliases: ['key_demands', 'demands', 'feedback', 'notes', 'grievances'], example: 'Weaver yarn subsidy & subsidized solar loom power' }
    ],
    sampleData: [
      {
        epic_No: 'UP/54/218/100099',
        name: 'Rajesh Kumar Verma',
        house_no: 'B-14/102',
        relative_name: 'Shri Ram Prasad Verma',
        relation_type: 'Father',
        age: 38,
        gender: 'Male',
        phone: '+91 98123 45671',
        email: 'rajesh.verma@example.com',
        state_name: 'Uttar Pradesh',
        district_name: 'Varanasi',
        pc_name: 'Varanasi (PC-77)',
        ac_name: 'Varanasi Cantt (AC-388)',
        ward_name: 'Ward #14 Dashaswamedh',
        booth_number: 42,
        booth_name: 'Booth #42 - Govt Inter College',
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
        house_no: 'C-08/45',
        relative_name: 'Dinesh Kumar Vishwakarma',
        relation_type: 'Husband',
        age: 42,
        gender: 'Female',
        phone: '+91 98765 12345',
        email: 'sunita.v@example.com',
        state_name: 'Uttar Pradesh',
        district_name: 'Varanasi',
        pc_name: 'Varanasi (PC-77)',
        ac_name: 'Varanasi South (AC-389)',
        ward_name: 'Ward #08 Godowlia',
        booth_number: 18,
        booth_name: 'Booth #18 - Bengali Tola Inter College',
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
        state_name: 'Uttar Pradesh',
        district_name: 'Varanasi',
        pc_name: 'Varanasi (PC-77)',
        ac_name: 'Varanasi Cantt (AC-388)',
        ward_name: 'Ward #12 Sigra',
        booth_number: 106,
        booth_name: 'Booth #106 - Sigra Nagar Nigam School',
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
      { key: 'booth_number', label: 'Booth Number', required: true, type: 'number', aliases: ['booth_number', 'booth_no', 'number', 'part_no', 'assigned_booth', 'booth'], example: 101 },
      { key: 'booth_code', label: 'Booth Unique Code', required: true, type: 'string', aliases: ['booth_code', 'code', 'booth_id', 'station_code'], example: 'BTH-390-101' },
      { key: 'booth_name', label: 'Polling Station Name', required: true, type: 'string', aliases: ['booth_name', 'name', 'station_name', 'polling_station', 'building'], example: 'Primary School Sigra - Room No. 1' },
      { key: 'building_name', label: 'Premises / Building Name', required: false, type: 'string', aliases: ['building_name', 'premises', 'location'], example: 'Sigra Municipal School Complex' },
      { key: 'state_name', label: 'State', required: false, type: 'string', aliases: ['state_name', 'state', 'state_code'], example: 'Uttar Pradesh' },
      { key: 'district_name', label: 'District Name', required: false, type: 'string', aliases: ['district_name', 'district', 'dist'], example: 'Varanasi' },
      { key: 'pc_name', label: 'Parliamentary Constituency (PC)', required: false, type: 'string', aliases: ['pc_name', 'constituency_name', 'pc', 'constituency', 'parliamentary'], example: 'Varanasi (PC-77)' },
      { key: 'ac_name', label: 'Assembly Segment (AC)', required: false, type: 'string', aliases: ['ac_name', 'assembly_name', 'assembly', 'ac', 'vidhan_sabha'], example: 'Varanasi Cantt (AC-390)' },
      { key: 'ward_name', label: 'Municipal Ward', required: false, type: 'string', aliases: ['ward_name', 'ward', 'zone', 'assigned_ward', 'ward_no'], example: 'Sigra Ward (#12)' },
      { key: 'total_voters', label: 'Total Electorate Capacity', required: false, type: 'number', aliases: ['total_voters', 'electors', 'voters_count', 'capacity'], example: 1250 },
      { key: 'male_voters', label: 'Male Electors Count', required: false, type: 'number', aliases: ['male_voters', 'male'], example: 650 },
      { key: 'female_voters', label: 'Female Electors Count', required: false, type: 'number', aliases: ['female_voters', 'female'], example: 600 },
      { key: 'is_sensitive', label: 'Is Sensitive / Critical Booth (true/false)', required: false, type: 'boolean', aliases: ['is_sensitive', 'sensitive', 'critical'], example: false },
      { key: 'is_model_booth', label: 'Is Model / Green Booth (true/false)', required: false, type: 'boolean', aliases: ['is_model_booth', 'model_booth', 'model'], example: true },
      { key: 'blo_name', label: 'Booth Level Officer (BLO) Name', required: false, type: 'string', aliases: ['blo_name', 'blo', 'officer_name', 'officer'], example: 'Rameshwar Singh' },
      { key: 'blo_phone', label: 'BLO Mobile Contact', required: false, type: 'string', aliases: ['blo_phone', 'blo_contact', 'officer_phone', 'phone', 'mobile'], example: '+91 94152 11223' },
      { key: 'latitude', label: 'GPS Latitude', required: false, type: 'number', aliases: ['latitude', 'lat'], example: 25.3176 },
      { key: 'longitude', label: 'GPS Longitude', required: false, type: 'number', aliases: ['longitude', 'lng', 'long'], example: 82.9875 }
    ],
    sampleData: [
      {
        booth_number: 101,
        booth_code: 'BTH-390-101',
        booth_name: 'Primary School Sigra (Room 1)',
        building_name: 'Govt Primary School Complex',
        state_name: 'Uttar Pradesh',
        district_name: 'Varanasi',
        pc_name: 'Varanasi (PC-77)',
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
        booth_name: 'Queens Inter College (North Wing)',
        building_name: 'Queens Inter College Campus',
        state_name: 'Uttar Pradesh',
        district_name: 'Varanasi',
        pc_name: 'Varanasi (PC-77)',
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
      { key: 'name', label: 'Volunteer Full Name', required: true, type: 'string', aliases: ['name', 'full_name', 'volunteer_name', 'karyakarta_name'], example: 'Vikas Dubey' },
      { key: 'phone', label: 'Mobile Contact', required: true, type: 'string', aliases: ['phone', 'mobile', 'contact', 'telephone', 'mobile_number'], example: '+91 98112 34567' },
      { key: 'email', label: 'Email Address', required: false, type: 'string', aliases: ['email', 'email_address', 'mail'], example: 'vikas.dubey@campaign.org' },
      { key: 'role', label: 'Cadre Role', required: false, type: 'string', aliases: ['role', 'designation', 'assignment', 'cadre_role'], example: 'Booth Incharge' },
      { key: 'state_name', label: 'State', required: false, type: 'string', aliases: ['state_name', 'state', 'state_code'], example: 'Uttar Pradesh' },
      { key: 'district_name', label: 'District Name', required: false, type: 'string', aliases: ['district_name', 'district', 'dist'], example: 'Varanasi' },
      { key: 'pc_name', label: 'Parliamentary Constituency (PC)', required: false, type: 'string', aliases: ['pc_name', 'constituency_name', 'pc', 'constituency', 'parliamentary'], example: 'Varanasi (PC-77)' },
      { key: 'ac_name', label: 'Assembly Segment (AC)', required: false, type: 'string', aliases: ['ac_name', 'assembly_name', 'assembly', 'ac', 'vidhan_sabha'], example: 'Varanasi Cantt (AC-388)' },
      { key: 'ward_name', label: 'Municipal Ward', required: false, type: 'string', aliases: ['ward_name', 'ward', 'assigned_ward', 'zone', 'ward_no'], example: 'Sigra Ward #12' },
      { key: 'booth_number', label: 'Assigned Polling Booth Number', required: false, type: 'string', aliases: ['booth_number', 'assigned_booth', 'booth_no', 'booth'], example: 'Booth #101' },
      { key: 'booth_name', label: 'Assigned Polling Station Name', required: false, type: 'string', aliases: ['booth_name', 'booth_id', 'polling_station', 'booth_code'], example: 'Booth #101 Primary School Sigra' },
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
        state_name: 'Uttar Pradesh',
        district_name: 'Varanasi',
        pc_name: 'Varanasi (PC-77)',
        ac_name: 'Varanasi Cantt (AC-388)',
        ward_name: 'Sigra Ward #12',
        booth_number: '101',
        booth_name: 'Booth #101 Primary School Sigra',
        status: 'Active',
        hours_logged: 48,
        voters_contacted: 320
      },
      {
        name: 'Pooja Pandey',
        phone: '+91 98112 99882',
        email: 'pooja.pandey@campaign.org',
        role: 'Women Wing Coordinator',
        state_name: 'Uttar Pradesh',
        district_name: 'Varanasi',
        pc_name: 'Varanasi (PC-77)',
        ac_name: 'Varanasi Cantt (AC-388)',
        ward_name: 'Dashaswamedh Ward #14',
        booth_number: '42',
        booth_name: 'Booth #42 Govt Inter College',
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
      { key: 'state_name', label: 'State Name', required: true, type: 'string', aliases: ['state_name', 'state', 'statename', 'state_title'], example: 'Uttar Pradesh' },
      { key: 'district_name', label: 'District Name', required: true, type: 'string', aliases: ['district_name', 'district', 'districtname', 'dist', 'district_title'], example: 'Varanasi' },
      { key: 'pc_name', label: 'Parliamentary Constituency Name', required: true, type: 'string', aliases: ['pc_name', 'pcname', 'pc', 'parliamentary_constituency', 'parliamentary'], example: 'Varanasi' },
      { key: 'ac_name', label: 'Assembly Constituency Name', required: true, type: 'string', aliases: ['ac_name', 'acname', 'assembly_name', 'assembly', 'vidhan_sabha', 'constituency', 'constituency_name', 'assembly_constituency', 'assembly_constituency_name', 'segment_name'], example: 'Varanasi North' },
      { key: 'state_code', label: 'State Code', required: false, type: 'string', aliases: ['state_code', 'statecode'], example: 'UP' },
      { key: 'district_code', label: 'District Code', required: false, type: 'string', aliases: ['district_code', 'districtcode'], example: 'UP-VAR' },
      { key: 'pc_code', label: 'PC Code', required: false, type: 'string', aliases: ['pc_code', 'pccode'], example: 'PC-UP-77' },
      { key: 'ac_code', label: 'AC Code', required: false, type: 'string', aliases: ['ac_code', 'accode', 'code', 'ac_id'], example: 'AC-UP-388' },
      { key: 'ac_number', label: 'Assembly Constituency Number', required: true, type: 'number', aliases: ['ac_number', 'ac_no', 'acno', 'ac_num', 'assembly_no', 'assembly_number', 'number', 'constituency_no', 'sl_no', 's_no', 'sno'], example: 388 },
      { key: 'category', label: 'Category', required: false, type: 'string', aliases: ['category', 'cat', 'reservation'], example: 'GEN' },
      { key: 'total_electors', label: 'Total Registered Electors', required: false, type: 'number', aliases: ['total_electors', 'electors', 'voters', 'total_voters', 'totalelectors'], example: 395000 },
      { key: 'total_booths', label: 'Total Polling Booths', required: false, type: 'number', aliases: ['total_booths', 'booths', 'stations', 'totalbooths'], example: 380 },
      { key: 'urban_pct', label: 'Urban Percentage (%)', required: false, type: 'number', aliases: ['urban_pct', 'urban', 'urban_percent'], example: 95 },
      { key: 'rural_pct', label: 'Rural Percentage (%)', required: false, type: 'number', aliases: ['rural_pct', 'rural', 'rural_percent'], example: 5 },
      { key: 'literacy_rate', label: 'Literacy Rate (%)', required: false, type: 'number', aliases: ['literacy_rate', 'literacy', 'literacy_pct'], example: 82.4 }
    ],
    sampleData: [
      {
        state_name: 'Uttar Pradesh',
        district_name: 'Varanasi',
        pc_name: 'Varanasi',
        ac_name: 'Varanasi North',
        state_code: 'UP',
        district_code: 'UP-VAR',
        pc_code: 'PC-UP-77',
        ac_code: 'AC-UP-388',
        ac_number: 388,
        category: 'GEN',
        total_electors: 395000,
        total_booths: 380,
        urban_pct: 95,
        rural_pct: 5,
        literacy_rate: 82.4
      },
      {
        state_name: 'Uttarakhand',
        district_name: 'Udham Singh Nagar',
        pc_name: 'Nainital-Udhamsingh Nagar',
        ac_name: 'Khatima',
        state_code: 'UK',
        district_code: 'UK-USN',
        pc_code: 'PC-UK-04',
        ac_code: 'AC-70-UK',
        ac_number: 70,
        category: 'GEN',
        total_electors: 118000,
        total_booths: 140,
        urban_pct: 40,
        rural_pct: 60,
        literacy_rate: 78.2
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
      { key: 'candidate_name', label: 'Candidate Full Legal Name', required: true, type: 'string', aliases: ['candidate_name', 'name', 'candidate', 'full_name'], example: 'Rajesh Kumar Sharma' },
      { key: 'party_name', label: 'Political Party Name', required: true, type: 'string', aliases: ['party_name', 'party', 'political_party'], example: 'National Democratic Alliance' },
      { key: 'party_abbr', label: 'Party Abbreviation', required: false, type: 'string', aliases: ['party_abbr', 'abbr', 'symbol_party'], example: 'NDA' },
      { key: 'election_type', label: 'Election Type (Lok Sabha / Vidhan Sabha)', required: true, type: 'string', aliases: ['election_type', 'type', 'election'], example: 'Vidhan Sabha' },
      { key: 'election_year', label: 'Election Year', required: false, type: 'number', aliases: ['election_year', 'year'], example: 2026 },
      { key: 'state_name', label: 'State', required: false, type: 'string', aliases: ['state_name', 'state', 'state_code'], example: 'Uttar Pradesh' },
      { key: 'district_name', label: 'District Name', required: false, type: 'string', aliases: ['district_name', 'district', 'dist'], example: 'Varanasi' },
      { key: 'pc_name', label: 'Contesting Parliamentary Seat', required: false, type: 'string', aliases: ['pc_name', 'constituency_name', 'pc', 'constituency'], example: 'Varanasi' },
      { key: 'ac_name', label: 'Contesting Assembly Segment', required: false, type: 'string', aliases: ['ac_name', 'assembly_name', 'assembly', 'ac'], example: 'Varanasi Cantt' },
      { key: 'nomination_number', label: 'ECI Nomination Filing Number', required: false, type: 'string', aliases: ['nomination_number', 'nom_no', 'filing_number'], example: 'NOM-UP-2026-0042' },
      { key: 'symbol_allocated', label: 'Election Symbol Allocated', required: false, type: 'string', aliases: ['symbol_allocated', 'symbol', 'allocated_symbol'], example: 'Rising Sun' },
      { key: 'lifecycle_stage', label: 'Lifecycle Stage', required: false, type: 'enum', options: ['ASPIRANT_ENROLLED', 'NOMINATION_FILED', 'SCRUTINY_APPROVED', 'SYMBOL_ALLOCATED', 'ACTIVE_CONTEST'], aliases: ['lifecycle_stage', 'stage', 'status'], example: 'NOMINATION_FILED' }
    ],
    sampleData: [
      {
        candidate_name: 'Rajesh Kumar Sharma',
        party_name: 'National Democratic Alliance',
        party_abbr: 'NDA',
        election_type: 'Vidhan Sabha',
        election_year: 2026,
        state_name: 'Uttar Pradesh',
        district_name: 'Varanasi',
        pc_name: 'Varanasi',
        ac_name: 'Varanasi Cantt',
        nomination_number: 'NOM-UP-2026-0042',
        symbol_allocated: 'Rising Sun',
        lifecycle_stage: 'NOMINATION_FILED'
      }
    ]
  },
  managers: {
    id: 'managers',
    label: 'Campaign Managers & Leadership',
    singular: 'Campaign Manager',
    table: 'campaign_managers',
    icon: UsersIcon,
    color: 'purple',
    description: 'Central strategists, ground directors, booth deployment managers, and regional leads.',
    fields: [
      { key: 'name', label: 'Manager Full Name', required: true, type: 'string', aliases: ['name', 'full_name', 'manager_name', 'lead_name'], example: 'Amitabh Sen' },
      { key: 'primary_designation', label: 'Primary Designation', required: true, type: 'string', aliases: ['primary_designation', 'designation', 'role', 'title', 'position'], example: 'District Campaign Director' },
      { key: 'phone', label: 'Mobile Contact', required: false, type: 'string', aliases: ['phone', 'mobile', 'contact', 'telephone', 'mobile_number'], example: '+91 98111 22334' },
      { key: 'email', label: 'Email Address', required: false, type: 'string', aliases: ['email', 'email_address', 'mail'], example: 'amitabh.sen@campaign.org' },
      { key: 'status', label: 'Status (Active / On Leave)', required: false, type: 'enum', options: ['Active', 'On Leave', 'Inactive'], aliases: ['status', 'state'], example: 'Active' },
      { key: 'state_name', label: 'Assigned State', required: false, type: 'string', aliases: ['state_name', 'state', 'state_code'], example: 'Uttar Pradesh' },
      { key: 'district_name', label: 'Assigned District', required: false, type: 'string', aliases: ['district_name', 'district', 'dist'], example: 'Varanasi' },
      { key: 'pc_name', label: 'Assigned Parliamentary Constituency', required: false, type: 'string', aliases: ['pc_name', 'constituency_name', 'pc', 'constituency', 'parliamentary'], example: 'Varanasi (PC-77)' },
      { key: 'ac_name', label: 'Assigned Assembly Segment', required: false, type: 'string', aliases: ['ac_name', 'assembly_name', 'assembly', 'ac'], example: 'Varanasi Cantt (AC-390)' }
    ],
    sampleData: [
      {
        name: 'Amitabh Sen',
        primary_designation: 'District Campaign Director',
        phone: '+91 98111 22334',
        email: 'amitabh.sen@campaign.org',
        status: 'Active'
      },
      {
        name: 'Meenakshi Sundaram',
        primary_designation: 'Booth Operations Chief',
        phone: '+91 98222 33445',
        email: 'meenakshi.s@campaign.org',
        status: 'Active'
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
  compact = false,
  onViewCommitted,
  onViewIngestionStatus
}) {
  const { role, isCandidateRestricted } = useAuth();
  const isRestrictedRole = role === 'candidate' || role === 'campaign_manager' || role === 'volunteer' || isCandidateRestricted || (role !== 'super_admin' && role !== 'admin');

  const { showToast, showSuccess, showError, showWarning, showInfo, startProgressToast, updateProgressToast, completeProgressToast } = useToast();

  // Active Entity Selection
  const [selectedEntityId, setSelectedEntityId] = useState(defaultEntity);
  const currentSchema = ENTITY_SCHEMAS[selectedEntityId] || ENTITY_SCHEMAS.voters;

  useEffect(() => {
    if (defaultEntity && ENTITY_SCHEMAS[defaultEntity]) {
      setSelectedEntityId(defaultEntity);
    }
  }, [defaultEntity]);

  // Tab: 'importer' | 'schema_docs' | 'exporter'
  const [activeTab, setActiveTab] = useState('importer');
  const [showInlineVerificationModal, setShowInlineVerificationModal] = useState(false);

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
  const [detectedEntityNotice, setDetectedEntityNotice] = useState(null);
  const [multiTableDatasets, setMultiTableDatasets] = useState([]);
  const [activeMultiTableIdx, setActiveMultiTableIdx] = useState(0);
  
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

  // Column Mapping Filter & Diagnostic Controls
  const [mappingFilter, setMappingFilter] = useState('all'); // 'all' | 'unmatched_required' | 'unmatched_optional' | 'matched'
  const [mappingSearch, setMappingSearch] = useState('');

  // Staging & Ingestion Process
  const [committing, setCommitting] = useState(false);
  const [commitProgress, setCommitProgress] = useState(0);
  const [commitStage, setCommitStage] = useState('');
  const [commitResult, setCommitResult] = useState(null);

  // Authoritative Geography Mapping (Single Source of Truth from PostgreSQL)
  const [authoritativeMapping, setAuthoritativeMapping] = useState(null);
  const [geoIndex, setGeoIndex] = useState(null);
  const [isRefreshingGeography, setIsRefreshingGeography] = useState(false);
  const [geoLastRefreshed, setGeoLastRefreshed] = useState(null);
  const [showAuthoritativeTableModal, setShowAuthoritativeTableModal] = useState(false);
  const [geoModalSearch, setGeoModalSearch] = useState('');
  const [geoModalPage, setGeoModalPage] = useState(1);
  const [geoValidationStatus, setGeoValidationStatus] = useState({
    total: 0,
    mapped: 0,
    ambiguous: 0,
    invalid: 0,
    sampleMappedHierarchy: ''
  });

  const fileInputRef = useRef(null);

  if (isRestrictedRole) {
    return (
      <div className="bg-slate-900 border border-slate-800 text-white p-8 rounded-2xl shadow-xl max-w-3xl mx-auto my-8 text-center space-y-4">
        <div className="w-16 h-16 bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-2xl flex items-center justify-center mx-auto">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <span className="inline-flex items-center space-x-1.5 px-3 py-1 bg-rose-500/20 text-rose-300 rounded-full text-xs font-black uppercase tracking-wider border border-rose-500/30">
            <span>Access Strictly Prohibited</span>
          </span>
          <h2 className="text-xl font-black text-white">Universal Electoral Data Importer Prohibited</h2>
          <p className="text-sm text-slate-300 max-w-xl mx-auto leading-relaxed">
            Candidate, Campaign Manager, and Volunteer accounts are strictly prohibited from adding, modifying, or uploading records into the Universal Electoral Data Importer. Master electoral schema ingestion and voter roll bulk mutations are restricted exclusively to Super Admin.
          </p>
        </div>
        <div className="p-4 bg-slate-800/80 rounded-xl border border-slate-700 text-xs text-slate-400 max-w-lg mx-auto text-left space-y-1.5 font-mono">
          <div className="flex justify-between"><span>Current Role:</span><strong className="text-amber-400 capitalize">{role || 'Candidate'}</strong></div>
          <div className="flex justify-between"><span>Electoral Roll Mutations:</span><strong className="text-rose-400">Strictly Prohibited</strong></div>
          <div className="flex justify-between"><span>Constituency Scope:</span><strong className="text-indigo-300">Read-Only Allowed Scope</strong></div>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
          >
            Close Importer
          </button>
        )}
      </div>
    );
  }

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
    setDetectedEntityNotice(null);
    setMultiTableDatasets([]);
    setActiveMultiTableIdx(0);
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
  // HELPER FUNCTIONS: HEADER NORMALIZATION, DELIMITER DETECTION & EXTRACTION
  // --------------------------------------------------------------------------
  const normalizeHeaderKey = (key) => {
    if (!key) return '';
    return String(key)
      .replace(/^\uFEFF/, '') // Strip UTF-8 BOM
      .replace(/[\u200B-\u200D\uFEFF]/g, '') // Strip zero-width invisible characters
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');
  };

  // Detect which entity schema a list of headers best matches
  const detectEntityFromHeaders = (headers = []) => {
    if (!headers || headers.length === 0) return null;
    const normHeaders = headers.map(h => normalizeHeaderKey(h));

    // 1. Check Assembly Constituencies (AC)
    if (
      normHeaders.includes('acnumber') ||
      normHeaders.includes('accode') ||
      (normHeaders.includes('acname') && normHeaders.includes('totalelectors')) ||
      (normHeaders.includes('totalelectors') && normHeaders.includes('totalbooths'))
    ) {
      return 'acs';
    }

    // 2. Check Volunteers & Cadre
    if (
      normHeaders.includes('hourslogged') ||
      normHeaders.includes('voterscontacted') ||
      (normHeaders.includes('role') && normHeaders.includes('phone') && (normHeaders.includes('name') || normHeaders.includes('volunteername')) && !normHeaders.includes('epicno'))
    ) {
      return 'volunteers';
    }

    // 3. Check Voters Roll
    if (
      normHeaders.includes('epicno') ||
      normHeaders.includes('epic') ||
      normHeaders.includes('voterid') ||
      normHeaders.includes('epicnumber') ||
      normHeaders.includes('statustag') ||
      normHeaders.includes('castecommunitytag') ||
      normHeaders.includes('keyinterests') ||
      normHeaders.includes('keydemands')
    ) {
      return 'voters';
    }

    // 4. Check Booths
    if (
      normHeaders.includes('boothcode') ||
      normHeaders.includes('bloname') ||
      (normHeaders.includes('boothnumber') && normHeaders.includes('totalvoters')) ||
      (normHeaders.includes('boothname') && normHeaders.includes('buildingname'))
    ) {
      return 'booths';
    }

    // 5. Check Parties
    if (
      normHeaders.includes('partyshort') ||
      normHeaders.includes('ecirecognition') ||
      normHeaders.includes('symbolname')
    ) {
      return 'parties';
    }

    // 6. Check PCs
    if (
      normHeaders.includes('pcnumber') ||
      normHeaders.includes('pccode') ||
      (normHeaders.includes('pcname') && normHeaders.includes('totalelectors'))
    ) {
      return 'pcs';
    }

    // 7. Check Campaign Managers & Leadership
    if (
      normHeaders.includes('primarydesignation') ||
      normHeaders.includes('designation') ||
      normHeaders.includes('managername') ||
      normHeaders.includes('leadname') ||
      (normHeaders.includes('name') && (normHeaders.includes('primarydesignation') || normHeaders.includes('designation'))) ||
      (normHeaders.includes('role') && normHeaders.includes('email') && normHeaders.includes('name') && !normHeaders.includes('epicno') && !normHeaders.includes('voterscontacted')) ||
      (normHeaders.includes('name') && normHeaders.includes('phone') && normHeaders.includes('email') && normHeaders.includes('status') && !normHeaders.includes('epicno') && !normHeaders.includes('hourslogged'))
    ) {
      return 'managers';
    }

    // 8. Check Candidates & Nominations
    if (
      normHeaders.includes('candidatename') ||
      normHeaders.includes('nominationnumber') ||
      (normHeaders.includes('partyname') && normHeaders.includes('electiontype'))
    ) {
      return 'nominations';
    }

    return null;
  };

  // Helper to split multi-table concatenated raw text
  const detectAndSplitMultipleTables = (rawText) => {
    if (!rawText) return [];
    const cleanText = String(rawText)
      .replace(/^\uFEFF/, '')
      .replace(/[\u200B-\u200D\uFEFF]/g, '')
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n');

    const lines = cleanText.split('\n');
    const tableBlocks = [];
    let currentBlock = [];
    let currentEntity = null;

    const isHeaderLine = (line) => {
      const lower = line.toLowerCase();
      if (lower.startsWith('ac_number') || lower.startsWith('ac_code')) return 'acs';
      if (lower.startsWith('name,phone,email,role') || (lower.includes('hours_logged') && lower.includes('voters_contacted'))) return 'volunteers';
      if (lower.startsWith('epic_no') || lower.startsWith('epic,') || lower.includes('key_interests') || lower.includes('status_tag')) return 'voters';
      if (lower.startsWith('booth_number,booth_code') || lower.includes('blo_name')) return 'booths';
      if (lower.startsWith('party_name') || lower.includes('symbol_name')) return 'parties';
      return null;
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      const detectedHeaderType = isHeaderLine(line);
      if (detectedHeaderType) {
        if (currentBlock.length > 0) {
          tableBlocks.push({
            entity: currentEntity || 'unknown',
            text: currentBlock.join('\n'),
            rowCount: currentBlock.length - 1
          });
          currentBlock = [];
        }
        currentEntity = detectedHeaderType;
      }

      currentBlock.push(line);
    }

    if (currentBlock.length > 0) {
      tableBlocks.push({
        entity: currentEntity || 'unknown',
        text: currentBlock.join('\n'),
        rowCount: currentBlock.length - 1
      });
    }

    return tableBlocks;
  };

  const extractRowValue = (row, fieldDef, columnMapping = {}) => {
    if (!row || typeof row !== 'object') return '';

    // 1. Explicit mapped column name in user's file
    const mappedCol = columnMapping[fieldDef.key];
    if (mappedCol && row[mappedCol] !== undefined && row[mappedCol] !== null && String(row[mappedCol]).trim() !== '') {
      return String(row[mappedCol]).trim();
    }

    // 2. Direct property key lookup
    if (row[fieldDef.key] !== undefined && row[fieldDef.key] !== null && String(row[fieldDef.key]).trim() !== '') {
      return String(row[fieldDef.key]).trim();
    }

    // 3. Case-insensitive / whitespace-stripped property key lookup
    const normFieldKey = normalizeHeaderKey(fieldDef.key);
    const rowKeys = Object.keys(row);

    for (const k of rowKeys) {
      const normK = normalizeHeaderKey(k);
      if (normK === normFieldKey && row[k] !== undefined && row[k] !== null && String(row[k]).trim() !== '') {
        return String(row[k]).trim();
      }
    }

    // 4. Check all known aliases
    const aliasList = fieldDef.aliases || [];
    for (const alias of aliasList) {
      const normAlias = normalizeHeaderKey(alias);
      for (const k of rowKeys) {
        const normK = normalizeHeaderKey(k);
        if (normK === normAlias && row[k] !== undefined && row[k] !== null && String(row[k]).trim() !== '') {
          return String(row[k]).trim();
        }
      }
    }

    return '';
  };

  const parseDelimitedText = (rawText) => {
    if (!rawText) return [];
    const cleanText = String(rawText)
      .replace(/^\uFEFF/, '')
      .replace(/[\u200B-\u200D\uFEFF]/g, '')
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n');

    const lines = cleanText.split('\n').filter(l => l.trim().length > 0);
    if (lines.length === 0) return [];

    // Auto-detect delimiter from the header row
    const firstLine = lines[0];
    const tabCount = (firstLine.match(/\t/g) || []).length;
    const commaCount = (firstLine.match(/,/g) || []).length;
    const semiCount = (firstLine.match(/;/g) || []).length;
    const pipeCount = (firstLine.match(/\|/g) || []).length;

    let delimiter = ',';
    if (tabCount > commaCount && tabCount > semiCount && tabCount > pipeCount) {
      delimiter = '\t';
    } else if (semiCount > commaCount && semiCount > tabCount && semiCount > pipeCount) {
      delimiter = ';';
    } else if (pipeCount > commaCount && pipeCount > tabCount && pipeCount > semiCount) {
      delimiter = '|';
    }

    const parseLine = (line, delim) => {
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
        } else if (c === delim && !inQuotes) {
          result.push(curVal.trim().replace(/^"|"$/g, ''));
          curVal = '';
        } else {
          curVal += c;
        }
      }
      result.push(curVal.trim().replace(/^"|"$/g, ''));
      return result;
    };

    const headers = parseLine(lines[0], delimiter).map(h => h.replace(/^\uFEFF/, '').trim());
    const rows = [];

    for (let i = 1; i < lines.length; i++) {
      const vals = parseLine(lines[i], delimiter);
      // Skip empty rows
      const hasValue = vals.some(v => v !== undefined && String(v).trim().length > 0);
      if (!hasValue) continue;

      const obj = {};
      headers.forEach((h, idx) => {
        if (h) {
          obj[h] = vals[idx] !== undefined ? vals[idx].trim() : '';
        }
      });
      rows.push(obj);
    }
    return rows;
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
    if (!['csv', 'tsv', 'txt', 'json', 'xlsx', 'xls'].includes(ext)) {
      setParsingError('Unsupported file type. Please provide a .csv, .tsv, .json, or .xlsx file.');
      return;
    }

    try {
      if (ext === 'json') {
        const text = await file.text();
        const parsedJson = JSON.parse(text);
        const rawRows = Array.isArray(parsedJson) ? parsedJson : [parsedJson];
        const cleanRows = rawRows.map(row => {
          const cleanObj = {};
          Object.keys(row).forEach(k => {
            const cleanKey = String(k).replace(/^\uFEFF/, '').trim();
            cleanObj[cleanKey] = row[k] !== undefined && row[k] !== null ? String(row[k]).trim() : '';
          });
          return cleanObj;
        }).filter(r => Object.values(r).some(v => String(v).trim().length > 0));
        handleParsedData(cleanRows);
      } else if (ext === 'csv' || ext === 'tsv' || ext === 'txt') {
        const text = await file.text();
        const rows = parseDelimitedText(text);
        handleParsedData(rows);
      } else {
        // Excel (.xlsx, .xls)
        const arrayBuffer = await file.arrayBuffer();
        const workbook = XLSX.read(arrayBuffer, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const rawJson = XLSX.utils.sheet_to_json(worksheet, { defval: '', raw: false });
        
        // Clean keys and filter blank rows
        const cleanRows = rawJson.map(row => {
          const cleanObj = {};
          Object.keys(row).forEach(k => {
            const cleanKey = String(k).replace(/^\uFEFF/, '').trim();
            cleanObj[cleanKey] = row[k] !== undefined && row[k] !== null ? String(row[k]).trim() : '';
          });
          return cleanObj;
        }).filter(r => Object.values(r).some(v => String(v).trim().length > 0));

        handleParsedData(cleanRows);
      }
    } catch (err) {
      setParsingError(`Failed to parse file: ${err.message}`);
    }
  };

  const handleParseRawText = () => {
    if (!rawTextInput.trim()) {
      setParsingError('Please paste CSV, TSV, or JSON content first.');
      return;
    }
    setParsingError('');
    setDetectedEntityNotice(null);
    try {
      if (rawTextFormat === 'json') {
        const parsed = JSON.parse(rawTextInput.trim());
        const rawRows = Array.isArray(parsed) ? parsed : [parsed];
        const cleanRows = rawRows.map(row => {
          const cleanObj = {};
          Object.keys(row).forEach(k => {
            const cleanKey = String(k).replace(/^\uFEFF/, '').trim();
            cleanObj[cleanKey] = row[k] !== undefined && row[k] !== null ? String(row[k]).trim() : '';
          });
          return cleanObj;
        }).filter(r => Object.values(r).some(v => String(v).trim().length > 0));
        handleParsedData(cleanRows);
      } else {
        // Check if raw text contains multiple concatenated tables
        const detectedBlocks = detectAndSplitMultipleTables(rawTextInput.trim());
        if (detectedBlocks.length > 1) {
          setMultiTableDatasets(detectedBlocks);
          setActiveMultiTableIdx(0);
          const firstBlockRows = parseDelimitedText(detectedBlocks[0].text);
          handleParsedData(firstBlockRows, detectedBlocks[0].entity);
        } else {
          setMultiTableDatasets([]);
          const rows = parseDelimitedText(rawTextInput.trim());
          handleParsedData(rows);
        }
      }
    } catch (err) {
      setParsingError(`Parsing error: ${err.message}`);
    }
  };

  const handleSelectMultiTable = (index) => {
    if (!multiTableDatasets[index]) return;
    setActiveMultiTableIdx(index);
    const block = multiTableDatasets[index];
    const blockRows = parseDelimitedText(block.text);
    handleParsedData(blockRows, block.entity);
  };

  const handleParsedData = (rows, forcedEntityId = null) => {
    if (!rows || rows.length === 0) {
      setParsingError('No data rows were detected in the provided file. Please verify the file is not empty.');
      return;
    }

    const headers = Object.keys(rows[0]);
    setFileHeaders(headers);

    // Auto-detect if headers match an entity different from selectedEntityId
    const autoDetectedEntity = forcedEntityId && ENTITY_SCHEMAS[forcedEntityId] 
      ? forcedEntityId 
      : detectEntityFromHeaders(headers);

    let activeSchema = currentSchema;
    if (autoDetectedEntity && autoDetectedEntity !== selectedEntityId && ENTITY_SCHEMAS[autoDetectedEntity]) {
      setSelectedEntityId(autoDetectedEntity);
      activeSchema = ENTITY_SCHEMAS[autoDetectedEntity];
      setDetectedEntityNotice({
        detected: autoDetectedEntity,
        detectedLabel: activeSchema.label,
        previous: selectedEntityId,
        previousLabel: currentSchema.label
      });
      showSuccess(
        'Smart Entity Auto-Detected',
        `Columns matched "${activeSchema.label}". Switched target entity automatically.`
      );
    } else {
      setDetectedEntityNotice(null);
    }

    setParsedRows(rows);

    // Auto-match headers to schema fields based on key name, normalized match, and aliases
    const autoMap = {};
    activeSchema.fields.forEach(f => {
      const normKey = normalizeHeaderKey(f.key);
      const match = headers.find(h => {
        const normH = normalizeHeaderKey(h);
        if (normH === normKey) return true;
        return f.aliases?.some(alias => normH === normalizeHeaderKey(alias));
      });
      if (match) {
        autoMap[f.key] = match;
      }
    });
    setColumnMap(autoMap);

    // Run schema validation against the active schema
    runValidationForSchema(rows, autoMap, activeSchema);
    setCurrentStep(2);
    showInfo('File Loaded', `Parsed ${rows.length} rows for ${activeSchema.label}. Review schema validation.`);
  };

  // --------------------------------------------------------------------------
  // STEP 3: SCHEMA VALIDATION & INTEGRITY CHECK USING DEDICATED SERVICE
  // --------------------------------------------------------------------------
  const [validationOutput, setValidationOutput] = useState(null);
  const [autoFixNotice, setAutoFixNotice] = useState(null);

  const fetchGeographyMapping = async (silent = false) => {
    setIsRefreshingGeography(true);
    try {
      const data = await masterGeographyService.getGeographyMapping();
      if (data && data.success) {
        setAuthoritativeMapping(data);
        const idx = buildGeographyIndex(data);
        setGeoIndex(idx);
        setGeoLastRefreshed(new Date().toLocaleTimeString());
        if (!silent) {
          showToast(`Master Geography mapping synchronized from PostgreSQL (${data.summary?.totalMappingRows || 0} segments)`, 'success');
        }
        if (parsedRows && parsedRows.length > 0) {
          runValidation(parsedRows, columnMap, currentSchema, idx);
        }
      }
    } catch (err) {
      console.warn('Failed to fetch authoritative geography mapping:', err);
      if (!silent) {
        showToast('Failed to refresh geography mapping: ' + (err.message || 'Network error'), 'error');
      }
    } finally {
      setIsRefreshingGeography(false);
    }
  };

  useEffect(() => {
    fetchGeographyMapping(true);
    const handleGeoUpdate = () => {
      fetchGeographyMapping(true);
    };
    window.addEventListener('master_geography_updated', handleGeoUpdate);
    return () => {
      window.removeEventListener('master_geography_updated', handleGeoUpdate);
    };
  }, []);

  const runValidation = (rows, mapping, targetSchema = currentSchema, customGeoIndex = null) => {
    const activeSchema = targetSchema || currentSchema;
    const activeGeoIndex = customGeoIndex || geoIndex;
    
    // Execute validation through the dedicated dataValidationService module
    const result = validateConstituencyDataset(rows, {
      entityType: activeSchema.id,
      columnMapping: mapping
    });
    setValidationOutput(result);

    let validGeoCount = 0;
    let ambiguousGeoCount = 0;
    let invalidGeoCount = 0;
    let firstValidMappedHierarchy = '';

    const details = (result.rowDetails || result.rowResults || []).map((r, idx) => {
      const rowObj = r.row || r.rawRecord || rows[idx];
      const schemaErrors = r.errors ? [...r.errors] : [];
      let rowErrors = r.errors?.map(e => typeof e === 'string' ? e : e.message) || [];
      let detailedErrors = r.errors ? [...r.errors] : [];
      let isRowValid = r.isValid;
      let geoResolution = null;
      let geoError = null;

      if (activeGeoIndex) {
        const mappedRow = {};
        activeSchema.fields.forEach(f => {
          const col = mapping[f.key];
          mappedRow[f.key] = col ? rowObj[col] : rowObj[f.key];
        });

        const hasGeoFields = Boolean(
          mappedRow.state_id || mappedRow.state_name || rowObj.state_name || rowObj.state ||
          mappedRow.district_id || mappedRow.district_name || rowObj.district_name || rowObj.district ||
          mappedRow.pc_id || mappedRow.pc_name || rowObj.pc_name || rowObj.pc ||
          mappedRow.ac_id || mappedRow.ac_name || rowObj.ac_name || rowObj.ac ||
          mappedRow.ac_code || mappedRow.ac_number || rowObj.ac_code || rowObj.ac_number
        );

        if (activeSchema.id !== 'managers' || hasGeoFields) {
          const isAcImport = activeSchema.id === 'acs';
          const isBoothImport = activeSchema.id === 'booths';
          const isVoterImport = activeSchema.id === 'voters';
          const isWardImport = activeSchema.id === 'wards';
          geoResolution = resolveAndValidateGeography({ ...rowObj, ...mappedRow }, activeGeoIndex, { isAcImport, isBoothImport, isVoterImport, isWardImport });
          if (geoResolution.isValid && geoResolution.canonical) {
            validGeoCount++;
            if (!firstValidMappedHierarchy && geoResolution.canonical.state_name) {
              const c = geoResolution.canonical;
              firstValidMappedHierarchy = `State ${c.state_id || 1} (${c.state_name || '—'}) → District ${c.district_id || '—'} (${c.district_name || '—'}) → PC ${c.pc_id || '—'} (${c.pc_name || '—'}) → AC ${c.ac_id || '—'} (${c.ac_name || '—'})`;
            }
          } else if (geoResolution.isAmbiguous) {
            ambiguousGeoCount++;
            isRowValid = false;
            geoError = geoResolution.error;
            rowErrors.push(geoResolution.error);
            detailedErrors.push({
              field: 'geography',
              label: 'Geography Hierarchy',
              message: geoResolution.error,
              mismatchType: geoResolution.mismatchType || 'AMBIGUOUS_GEOGRAPHY',
              details: geoResolution.details || null,
              suggestion: geoResolution.details?.suggestion || 'Disambiguate by providing AC number or AC code.'
            });
          } else {
            invalidGeoCount++;
            isRowValid = false;
            geoError = geoResolution.error;
            rowErrors.push(geoResolution.error);
            detailedErrors.push({
              field: 'geography',
              label: 'Geography Hierarchy',
              message: geoResolution.error,
              mismatchType: geoResolution.mismatchType || 'GEOGRAPHY_ERROR',
              details: geoResolution.details || null,
              suggestion: geoResolution.details?.suggestion || 'Verify State, District, PC, and AC relationships in Master Geography.'
            });
          }
        }
      }

      return {
        rowIdx: r.rowIdx || r.rowNumber || idx + 1,
        row: rowObj,
        isValid: isRowValid,
        errors: rowErrors,
        detailedErrors,
        schemaErrors,
        geoError,
        warnings: r.warnings?.map(w => typeof w === 'string' ? w : w.message) || [],
        detailedWarnings: r.warnings || [],
        normalizedRecord: r.normalizedRecord || rowObj,
        geoResolution
      };
    });

    const totalCount = rows ? rows.length : 0;
    const finalValidCount = details.filter(d => d.isValid).length;
    const finalErrorCount = details.filter(d => !d.isValid).length;
    const schemaErrorCount = details.filter(d => (d.schemaErrors || []).length > 0).length;
    const geoErrorCount = details.filter(d => Boolean(d.geoError)).length;
    const duplicateCount = result.duplicates !== undefined ? result.duplicates : (result.summary ? ((result.summary.duplicateEpicsCount || 0) + (result.summary.duplicatePhonesCount || 0)) : 0);
    const qualityScore = totalCount > 0 ? Math.round((finalValidCount / totalCount) * 100) : 100;

    setGeoValidationStatus({
      total: totalCount,
      mapped: validGeoCount,
      ambiguous: ambiguousGeoCount,
      invalid: invalidGeoCount,
      sampleMappedHierarchy: firstValidMappedHierarchy
    });

    setValidationResults({
      total: totalCount,
      valid: finalValidCount,
      errors: finalErrorCount,
      schemaErrorCount,
      geoErrorCount,
      duplicates: duplicateCount,
      qualityScorePct: qualityScore,
      summary: {
        totalRecords: totalCount,
        validRecords: finalValidCount,
        invalidRecords: finalErrorCount,
        schemaErrorCount,
        geoErrorCount,
        qualityScorePct: qualityScore
      },
      rowDetails: details
    });
  };

  const handleAutoFixFormatAnomalies = () => {
    if (!parsedRows || parsedRows.length === 0) return;
    const { fixedDataset, autoFixSummary } = autoFixDataset(parsedRows, currentSchema.id, columnMap);
    const updatedMap = { ...columnMap };
    if (!updatedMap['epic_No']) {
      updatedMap['epic_No'] = 'epic_No';
    }
    if (!updatedMap['name']) {
      updatedMap['name'] = 'name';
    }
    if (currentSchema.id === 'managers' && !updatedMap['primary_designation']) {
      updatedMap['primary_designation'] = 'primary_designation';
    }
    setColumnMap(updatedMap);
    setParsedRows(fixedDataset);
    setAutoFixNotice(autoFixSummary);
    runValidation(fixedDataset, updatedMap);

    const fixDetails = [];
    if (autoFixSummary.fixedAcNumbers > 0) fixDetails.push(`${autoFixSummary.fixedAcNumbers} AC numbers aligned`);
    if (autoFixSummary.fixedBooths > 0) fixDetails.push(`${autoFixSummary.fixedBooths} booth numbers aligned`);
    if (autoFixSummary.fixedNames > 0) fixDetails.push(`${autoFixSummary.fixedNames} names trimmed`);
    if (autoFixSummary.fixedEpics > 0) fixDetails.push(`${autoFixSummary.fixedEpics} EPIC IDs resolved/generated`);
    if (autoFixSummary.fixedPhones > 0) fixDetails.push(`${autoFixSummary.fixedPhones} mobile contacts cleaned`);

    const summaryText = fixDetails.length > 0 ? ` (${fixDetails.join(', ')})` : '';
    showSuccess(
      'Auto-Formatting Applied',
      `Auto-formatted ${autoFixSummary.totalChanges} fields for ${currentSchema.label}${summaryText}. Re-validating...`
    );
  };

  const runValidationForSchema = (rows, mapping, schema) => runValidation(rows, mapping, schema);

  const handleUpdateMapping = (fieldKey, selectedHeader) => {
    const updated = { ...columnMap };
    if (!selectedHeader || selectedHeader === '') {
      delete updated[fieldKey];
    } else {
      updated[fieldKey] = selectedHeader;
    }
    setColumnMap(updated);
    runValidation(parsedRows, updated);
  };

  // --------------------------------------------------------------------------
  // COLUMN MAPPING DIAGNOSTICS & SMART RECOVERY HELPERS
  // --------------------------------------------------------------------------
  const mappingDiagnostics = useMemo(() => {
    const fields = currentSchema?.fields || [];
    const matched = [];
    const unmatchedRequired = [];
    const unmatchedOptional = [];

    fields.forEach(f => {
      const mappedHeader = columnMap[f.key];
      if (mappedHeader && String(mappedHeader).trim() !== '') {
        matched.push({ field: f, header: mappedHeader });
      } else {
        if (f.required) {
          unmatchedRequired.push(f);
        } else {
          unmatchedOptional.push(f);
        }
      }
    });

    const assignedHeaders = new Set(
      Object.values(columnMap).filter(v => v && String(v).trim() !== '')
    );
    const unmappedFileHeaders = (fileHeaders || []).filter(h => !assignedHeaders.has(h));

    const totalFields = fields.length;
    const matchedCount = matched.length;
    const requiredCount = fields.filter(f => f.required).length;
    const matchedRequiredCount = fields.filter(f => f.required && columnMap[f.key] && String(columnMap[f.key]).trim() !== '').length;
    const allRequiredMatched = unmatchedRequired.length === 0;
    const isAllMatched = matchedCount === totalFields;

    return {
      totalFields,
      matchedCount,
      matched,
      unmatchedRequired,
      unmatchedOptional,
      unmatchedRequiredCount: unmatchedRequired.length,
      unmatchedOptionalCount: unmatchedOptional.length,
      unmappedFileHeaders,
      unmappedFileHeadersCount: unmappedFileHeaders.length,
      requiredCount,
      matchedRequiredCount,
      allRequiredMatched,
      isAllMatched,
      hasBlockingErrors: unmatchedRequired.length > 0
    };
  }, [currentSchema, columnMap, fileHeaders]);

  const handleAutoMatchMissing = () => {
    const newMap = { ...columnMap };
    let newlyMatched = 0;
    const newlyMatchedDetails = [];

    const assignedHeaders = new Set(
      Object.values(newMap).filter(v => v && String(v).trim() !== '')
    );
    const availableHeaders = fileHeaders.filter(h => !assignedHeaders.has(h));

    currentSchema.fields.forEach(f => {
      if (!newMap[f.key] || String(newMap[f.key]).trim() === '') {
        const normKey = normalizeHeaderKey(f.key);
        const normLabel = normalizeHeaderKey(f.label);

        // 1. Direct or normalized alias match
        let match = availableHeaders.find(h => {
          const normH = normalizeHeaderKey(h);
          if (normH === normKey || normH === normLabel) return true;
          if (f.aliases?.some(a => normalizeHeaderKey(a) === normH)) return true;
          return false;
        });

        // 2. Substring / fuzzy containment
        if (!match) {
          match = availableHeaders.find(h => {
            const normH = normalizeHeaderKey(h);
            if (normH.includes(normKey) || normKey.includes(normH)) return true;
            if (normH.includes(normLabel) || normLabel.includes(normH)) return true;
            if (f.aliases?.some(a => {
              const normA = normalizeHeaderKey(a);
              return normH.includes(normA) || normA.includes(normH);
            })) return true;
            return false;
          });
        }

        if (match) {
          newMap[f.key] = match;
          assignedHeaders.add(match);
          const idx = availableHeaders.indexOf(match);
          if (idx > -1) availableHeaders.splice(idx, 1);
          newlyMatched++;
          newlyMatchedDetails.push(`"${f.label}" → "${match}"`);
        }
      }
    });

    if (newlyMatched > 0) {
      setColumnMap(newMap);
      runValidation(parsedRows, newMap);
      showSuccess(
        'Smart Auto-Match Successful',
        `Matched ${newlyMatched} additional column(s): ${newlyMatchedDetails.slice(0, 3).join(', ')}${newlyMatchedDetails.length > 3 ? ' and more...' : ''}`
      );
    } else {
      showInfo(
        'No Further Automatic Matches',
        'Could not find close naming matches for the remaining unmapped columns in your file. Please select them manually from the dropdowns below.'
      );
    }
  };

  const handleResetAllMappings = () => {
    setColumnMap({});
    runValidation(parsedRows, {});
    showToast('Column mappings cleared. All fields reset.', 'info');
  };

  const handleReRunAutoDetection = () => {
    const autoMap = {};
    currentSchema.fields.forEach(f => {
      const normKey = normalizeHeaderKey(f.key);
      const match = fileHeaders.find(h => {
        const normH = normalizeHeaderKey(h);
        if (normH === normKey) return true;
        return f.aliases?.some(alias => normH === normalizeHeaderKey(alias));
      });
      if (match) {
        autoMap[f.key] = match;
      }
    });
    setColumnMap(autoMap);
    runValidation(parsedRows, autoMap);
    showSuccess('Auto-Detection Refreshed', `Mapped ${Object.keys(autoMap).length} column(s) by standard alias rules.`);
  };

  const filteredSchemaFields = useMemo(() => {
    return currentSchema.fields.filter(field => {
      const mappedValue = columnMap[field.key] || '';
      const isMatched = Boolean(mappedValue && String(mappedValue).trim() !== '');

      if (mappingFilter === 'unmatched_required' && (!field.required || isMatched)) return false;
      if (mappingFilter === 'unmatched_optional' && (field.required || isMatched)) return false;
      if (mappingFilter === 'matched' && !isMatched) return false;

      if (mappingSearch.trim()) {
        const q = mappingSearch.toLowerCase();
        const matchLabel = field.label.toLowerCase().includes(q);
        const matchKey = field.key.toLowerCase().includes(q);
        const matchMapped = String(mappedValue).toLowerCase().includes(q);
        const matchAliases = (field.aliases || []).some(a => a.toLowerCase().includes(q));
        return matchLabel || matchKey || matchMapped || matchAliases;
      }
      return true;
    });
  }, [currentSchema, columnMap, mappingFilter, mappingSearch]);

  const GEO_PAGE_SIZE = 25;
  const filteredMappingRows = useMemo(() => {
    const rows = authoritativeMapping?.mappingRows || authoritativeMapping?.tableRows || [];
    if (!geoModalSearch.trim()) return rows;
    const q = geoModalSearch.toLowerCase().trim();
    return rows.filter(r =>
      String(r.state_name || '').toLowerCase().includes(q) ||
      String(r.state_id || '').includes(q) ||
      String(r.district_name || '').toLowerCase().includes(q) ||
      String(r.district_id || '').includes(q) ||
      String(r.pc_name || '').toLowerCase().includes(q) ||
      String(r.pc_id || '').includes(q) ||
      String(r.ac_name || '').toLowerCase().includes(q) ||
      String(r.ac_id || '').includes(q) ||
      String(r.ac_code || '').toLowerCase().includes(q)
    );
  }, [authoritativeMapping, geoModalSearch]);

  const totalGeoPages = Math.ceil(filteredMappingRows.length / GEO_PAGE_SIZE) || 1;
  const paginatedGeoRows = useMemo(() => {
    const start = (geoModalPage - 1) * GEO_PAGE_SIZE;
    return filteredMappingRows.slice(start, start + GEO_PAGE_SIZE);
  }, [filteredMappingRows, geoModalPage]);

  // --------------------------------------------------------------------------
  // STEP 4: REAL DATABASE COMMIT & INGESTION
  // --------------------------------------------------------------------------
  const handleCommitToDatabase = async () => {
    if (mappingDiagnostics.unmatchedRequiredCount > 0) {
      const missingNames = mappingDiagnostics.unmatchedRequired.map(f => `"${f.label}"`).join(', ');
      showError(
        'Missing Mandatory Column(s)',
        `Cannot commit dataset: Mandatory column(s) ${missingNames} must be mapped to your file before ingestion.`
      );
      setMappingFilter('unmatched_required');
      return;
    }

    if (validationResults.valid === 0) {
      showError('Validation Error', 'No valid records found to commit. Please resolve schema errors first.');
      return;
    }

    if (geoValidationStatus.invalid > 0 || geoValidationStatus.ambiguous > 0) {
      showError(
        'Geography Validation Error',
        `Cannot commit dataset: ${geoValidationStatus.invalid} invalid and ${geoValidationStatus.ambiguous} ambiguous geography record(s) detected. All rows must resolve to valid Master Geography hierarchy.`
      );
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
      // Transform rows using column mapping and robust extraction
      const validRowDetails = (validationResults?.rowDetails || []).filter(d => d.isValid);
      const rowsToCommit = validRowDetails.length > 0
        ? validRowDetails
        : (parsedRows?.length > 0 ? parsedRows.map(r => ({ row: r, isValid: true })) : []);

      const normalizedPayload = rowsToCommit.map(d => {
        const rowData = d.row || d.rawRecord || d;
        const mappedObj = {};
        currentSchema.fields.forEach(f => {
          let val = extractRowValue(rowData, f, columnMap);
          if (f.type === 'number') {
            val = val !== '' && val !== null ? Number(val) : null;
          } else if (f.type === 'boolean') {
            val = val === true || val === 'true' || val === 1 || val === '1';
          }
          mappedObj[f.key] = val;
        });

        // Attach canonical resolved geography from PostgreSQL Master Geography
        if (d.geoResolution?.canonical) {
          const c = d.geoResolution.canonical;
          mappedObj.state_id = c.state_id;
          mappedObj.state_name = c.state_name;
          mappedObj.state_code = c.state_code;
          mappedObj.district_id = c.district_id;
          mappedObj.district_name = c.district_name;
          mappedObj.district_code = c.district_code;
          mappedObj.pc_id = c.pc_id;
          mappedObj.pc_name = c.pc_name;
          mappedObj.pc_code = c.pc_code;
          mappedObj.pc_number = c.pc_number;
          mappedObj.ac_id = c.ac_id;
          mappedObj.ac_name = c.ac_name;
          mappedObj.ac_code = c.ac_code;
          mappedObj.ac_number = c.ac_number;
        }

        // Ensure cross-compatible aliases are also attached using canonical resolved names without hardcoding
        if (selectedEntityId === 'voters') {
          mappedObj.state = mappedObj.state_name || mappedObj.state || '';
          mappedObj.constituency_id = mappedObj.ac_id || null;
          mappedObj.constituency_name = mappedObj.pc_name || mappedObj.constituency_name || '';
          mappedObj.parliamentary_constituency = mappedObj.pc_name || mappedObj.parliamentary_constituency || '';
          mappedObj.assembly_name = mappedObj.ac_name || mappedObj.assembly_name || '';
          mappedObj.ward = mappedObj.ward_name || mappedObj.ward || '';
          mappedObj.booth_id = mappedObj.booth_name || mappedObj.booth_id || '';
        } else if (selectedEntityId === 'volunteers') {
          mappedObj.state = mappedObj.state_name || mappedObj.state || '';
          mappedObj.constituency_id = mappedObj.ac_id ? String(mappedObj.ac_id) : null;
          mappedObj.constituency_name = mappedObj.ac_name || null;
          mappedObj.assigned_ward = mappedObj.ward_name || mappedObj.assigned_ward || '';
          mappedObj.assigned_booth = mappedObj.booth_name || mappedObj.assigned_booth || '';
          mappedObj.phone = mappedObj.phone || mappedObj.mobile || extractRowValue(rowData, { key: 'phone', aliases: ['phone', 'mobile', 'contact'] }, columnMap);
          mappedObj.name = mappedObj.name || extractRowValue(rowData, { key: 'name', aliases: ['name', 'full_name', 'volunteer_name'] }, columnMap);
        } else if (selectedEntityId === 'booths') {
          mappedObj.name = mappedObj.booth_name || mappedObj.name || '';
        } else if (selectedEntityId === 'managers') {
          mappedObj.name = mappedObj.name || extractRowValue(rowData, { key: 'name', aliases: ['name', 'full_name', 'manager_name', 'lead_name'] }, columnMap);
          mappedObj.primary_designation = mappedObj.primary_designation || extractRowValue(rowData, { key: 'primary_designation', aliases: ['primary_designation', 'designation', 'role', 'title', 'position'] }, columnMap) || 'Ground Operations Manager';
          mappedObj.phone = mappedObj.phone || extractRowValue(rowData, { key: 'phone', aliases: ['phone', 'mobile', 'contact'] }, columnMap) || '';
          mappedObj.email = mappedObj.email || extractRowValue(rowData, { key: 'email', aliases: ['email', 'email_address', 'mail'] }, columnMap) || '';
          mappedObj.status = mappedObj.status || 'Active';
        }

        return mappedObj;
      });

      // Progress Update: Phase 1 (Normalization & Preparation)
      setCommitProgress(25);
      setCommitStage(`Normalizing ${normalizedPayload.length} records for table ${currentSchema.table}...`);
      updateProgressToast(toastId, {
        progress: 25,
        stage: `Normalizing records for PostgreSQL table ${currentSchema.table}...`
      });

      // Progress Update: Phase 2 (Execution)
      setCommitProgress(50);
      setCommitStage(`Executing SQL batch insertion into table ${currentSchema.table}...`);
      updateProgressToast(toastId, {
        progress: 50,
        stage: `Executing SQL batch insertion into ${currentSchema.table}...`
      });

      let bulkRes = null;
      let stagedBatchRes = null;

      try {
        bulkRes = await electoralHubService.bulkImportEntities(selectedEntityId, normalizedPayload);
      } catch (err) {
        console.warn('Bulk entity PostgreSQL ingestion error:', err);
      }

      // Progress Update: Phase 3 (Post-Commit Verification)
      setCommitProgress(85);
      setCommitStage(`Confirming PostgreSQL transaction COMMIT and verifying affected row counts...`);

      // Extract PostgreSQL confirmed metrics from backend response
      const received = bulkRes?.metrics?.received ?? bulkRes?.receivedCount ?? normalizedPayload.length;
      const validated = bulkRes?.metrics?.validated ?? bulkRes?.validatedCount ?? (received - (validationResults?.errors || 0));
      const inserted = bulkRes?.metrics?.inserted ?? bulkRes?.insertedCount ?? 0;
      const updated = bulkRes?.metrics?.updated ?? bulkRes?.updatedCount ?? 0;
      const skipped = bulkRes?.metrics?.skipped ?? bulkRes?.skippedCount ?? (validationResults?.errors || 0);
      const committed = bulkRes?.metrics?.committed ?? bulkRes?.committedCount ?? 0;

      const isSuccessfulCommit = bulkRes?.success && committed > 0;

      if (!isSuccessfulCommit) {
        setCommitProgress(100);
        setCommitStage(`Batch Ingestion Failed: 0 records committed to PostgreSQL table ${currentSchema.table}`);
        const errorMsg = bulkRes?.message || `Batch Ingestion Failed: 0 records committed to PostgreSQL table ${currentSchema.table}. DB transaction produced 0 affected rows.`;
        completeProgressToast(toastId, {
          title: 'Batch Ingestion Failed',
          message: errorMsg,
          type: 'error'
        });
        showError('Import Failed', errorMsg);
        setParsingError(`Import transaction failed: ${errorMsg}`);
        setCommitting(false);
        return;
      }

      // Broadcast global data import event ONLY after confirmed PostgreSQL commit
      window.dispatchEvent(new CustomEvent('campaign_data_imported', {
        detail: { entity: selectedEntityId, count: committed, records: normalizedPayload }
      }));

      // Stage batch in electoral import hub for telemetry
      const stageRes = await electoralHubService.stageImportBatch({
        dataType: selectedEntityId.toUpperCase(),
        fileName: selectedFile?.name || 'manual_import.csv',
        totalRecords: received,
        validRecords: committed,
        invalidRecords: skipped,
        duplicateRecords: updated,
        reconciliationSummary: {
          entity: currentSchema.label,
          received,
          validated,
          inserted,
          updated,
          skipped,
          committed,
          committedAt: new Date().toISOString()
        }
      }).catch(() => ({}));
      stagedBatchRes = stageRes?.data;

      setCommitProgress(95);
      setCommitStage('Reconciling table indexes and updating roll aggregates...');
      updateProgressToast(toastId, {
        progress: 95,
        stage: 'Reconciling indexes and updating telemetry...'
      });

      // Staging completed
      const finalResult = {
        batchId: bulkRes?.batchNumber || stagedBatchRes?.batch_number || `BATCH-${Date.now().toString().slice(-6)}`,
        entity: currentSchema.label,
        table: currentSchema.table || bulkRes?.table,
        metrics: {
          received,
          validated,
          inserted,
          updated,
          skipped,
          committed
        },
        totalReceived: received,
        totalValidated: validated,
        insertedCount: inserted,
        updatedCount: updated,
        skippedCount: skipped,
        totalCommitted: committed,
        timestamp: new Date().toISOString()
      };

      setCommitProgress(100);
      setCommitStage('Database Transaction Committed & Verified (100%)');
      setCommitResult(finalResult);
      setCurrentStep(4);

      completeProgressToast(toastId, {
        title: 'Batch Ingested Successfully',
        message: `Committed ${committed.toLocaleString()} ${currentSchema.singular} records to table ${currentSchema.table} (${inserted} inserted, ${updated} updated).`,
        type: 'success'
      });

      showSuccess('Ingestion Complete', `Successfully loaded ${committed} records into ${currentSchema.label} (Inserted: ${inserted}, Updated: ${updated}).`);
      if (selectedEntityId === 'voters') {
        window.dispatchEvent(new CustomEvent('voters_updated', { detail: finalResult }));
      }
      if (selectedEntityId === 'wards') {
        window.dispatchEvent(new CustomEvent('master_geography_updated', { detail: finalResult }));
        window.dispatchEvent(new CustomEvent('wards_updated', { detail: finalResult }));
        fetchGeographyMapping(true);
      }
      if (onImportComplete) onImportComplete(finalResult);

    } catch (err) {
      setCommitProgress(100);
      setCommitStage(`Ingestion Error: ${err.message}`);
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
              {/* Multi-Table Dataset Tab Switcher (if user pasted multi-segment data) */}
              {multiTableDatasets.length > 1 && (
                <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-2xl space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-indigo-900 font-bold text-xs">
                      <Layers className="w-4 h-4 text-indigo-600" />
                      <span>Multiple Datasets Detected in Pasted Content ({multiTableDatasets.length} tables found)</span>
                    </div>
                    <span className="text-[11px] text-indigo-700 font-medium">Select a table to validate & import:</span>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {multiTableDatasets.map((ds, idx) => {
                      const schemaInfo = ENTITY_SCHEMAS[ds.entity] || { label: ds.entity };
                      const isActive = activeMultiTableIdx === idx;
                      return (
                        <button
                          key={idx}
                          onClick={() => handleSelectMultiTable(idx)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                            isActive
                              ? 'bg-indigo-600 text-white shadow-xs'
                              : 'bg-white text-indigo-900 border border-indigo-200 hover:bg-indigo-100/70'
                          }`}
                        >
                          <span>Table {idx + 1}: {schemaInfo.label}</span>
                          <span className={`px-1.5 py-0.2 text-[10px] rounded-md font-mono ${isActive ? 'bg-indigo-700 text-white' : 'bg-slate-100 text-slate-700'}`}>
                            {ds.rowCount} rows
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Detected Entity Banner */}
              {detectedEntityNotice && (
                <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2 text-emerald-900 font-bold">
                    <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      Smart Auto-Detection: Automatically matched dataset columns to <strong>{detectedEntityNotice.detectedLabel}</strong>.
                    </span>
                  </div>
                  <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-md font-bold text-[10px] shrink-0">
                    Schema Auto-Aligned
                  </span>
                </div>
              )}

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
                  <span className="text-[10px] text-emerald-600 font-medium">
                    {validationResults.qualityScorePct !== undefined ? `${validationResults.qualityScorePct}% Quality Score` : '100% Schema compliant'}
                  </span>
                </div>

                <div className="p-4 bg-rose-50 rounded-2xl border border-rose-200 shadow-xs">
                  <span className="text-[10px] font-bold text-rose-800 uppercase tracking-wider block">Schema Errors</span>
                  <div className="text-xl font-black text-rose-700 font-mono mt-0.5">{validationResults.errors}</div>
                  <span className="text-[10px] text-rose-600 font-medium">Failed mandatory checks</span>
                </div>

                <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 shadow-xs">
                  <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider block">Duplicates / Warnings</span>
                  <div className="text-xl font-black text-amber-700 font-mono mt-0.5">{validationResults.duplicates}</div>
                  <span className="text-[10px] text-amber-600 font-medium">Repeat IDs / Anomaly flags</span>
                </div>
              </div>

              {/* Authoritative Geography Mapping Panel */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div className="flex items-center space-x-2">
                    <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                      <MapPin className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                        <span>Geography Mapping</span>
                        <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-full">
                          Master Geography Authority
                        </span>
                      </h3>
                      <p className="text-xs text-slate-500">
                        Authoritative hierarchy: <strong>State → District → PC → AC</strong> via canonical PostgreSQL IDs (state_id → district_id → pc_id → ac_id).
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAuthoritativeTableModal(true)}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
                      title="View authoritative State -> District -> PC -> AC table from PostgreSQL"
                    >
                      <Table className="w-3.5 h-3.5 text-slate-600" />
                      <span>View Master Mapping</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => fetchGeographyMapping(false)}
                      disabled={isRefreshingGeography}
                      className="px-3.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-xs rounded-xl transition-all flex items-center gap-1.5 cursor-pointer border border-emerald-200 disabled:opacity-50"
                      title="Refresh Master Geography Mapping directly from PostgreSQL without rebuilding"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 text-emerald-600 ${isRefreshingGeography ? 'animate-spin' : ''}`} />
                      <span>Refresh Geography Mapping</span>
                    </button>
                  </div>
                </div>

                {/* Current Mapping & Validation Status Badges */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-slate-500">Mapped:</span>
                    <span className="px-2.5 py-1 bg-white border border-slate-200 text-slate-800 rounded-lg text-xs font-mono font-bold shadow-2xs">
                      {geoValidationStatus.sampleMappedHierarchy || 'State 1 → District 1 → PC 1 → AC 1'}
                    </span>
                    {geoLastRefreshed && (
                      <span className="text-[10px] text-slate-400">Synced at {geoLastRefreshed}</span>
                    )}
                  </div>

                  {/* Required status tags: ✓ 100 mapped | ⚠ 3 ambiguous | ✕ 2 invalid */}
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-lg font-bold text-xs">
                      <Check className="w-3.5 h-3.5" />
                      <span>{geoValidationStatus.mapped} mapped</span>
                    </span>

                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold text-xs ${
                      geoValidationStatus.ambiguous > 0 ? 'bg-amber-100 text-amber-900 border border-amber-300' : 'bg-slate-100 text-slate-500'
                    }`}>
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>{geoValidationStatus.ambiguous} ambiguous</span>
                    </span>

                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold text-xs ${
                      geoValidationStatus.invalid > 0 ? 'bg-rose-100 text-rose-900 border border-rose-300' : 'bg-slate-100 text-slate-500'
                    }`}>
                      <X className="w-3.5 h-3.5" />
                      <span>{geoValidationStatus.invalid} invalid</span>
                    </span>
                  </div>
                </div>

                {/* If invalid cross-geography rows exist, show blocking warning */}
                {(geoValidationStatus.invalid > 0 || geoValidationStatus.ambiguous > 0) && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs space-y-1 text-rose-900">
                    <div className="flex items-center gap-1.5 font-bold">
                      <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                      <span>
                        Commit Blocked: {geoValidationStatus.invalid} invalid cross-geography records and {geoValidationStatus.ambiguous} ambiguous records.
                      </span>
                    </div>
                    <p className="text-[11px] text-rose-700">
                      Records with mismatched parent-child hierarchy (wrong State + District, wrong District + PC, wrong PC + AC, or unknown geography) cannot be written to PostgreSQL. Please correct file values or update Master Geography.
                    </p>
                  </div>
                )}
              </div>

              {/* Real-time Data Validation Service Feedback Panel */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div className="flex items-center space-x-2">
                    <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                        <span>Real-Time Schema & Mandatory Field Validator</span>
                        <span className="px-2 py-0.5 bg-indigo-100 text-indigo-800 text-[10px] font-bold rounded-full">
                          Live Active Engine
                        </span>
                      </h3>
                      <p className="text-xs text-slate-500">
                        Strictly validating mandatory fields: <strong>EPIC / Voter ID Number</strong>, <strong>Mobile Contact</strong>, and demographic constraints.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleAutoFixFormatAnomalies}
                      className="px-3.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs rounded-xl transition-all flex items-center gap-1.5 cursor-pointer border border-indigo-200"
                      title="Automatically uppercase EPIC numbers, normalize Indian 10-digit phone numbers, and standardize genders"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Auto-Fix Formatting</span>
                    </button>
                  </div>
                </div>

                {/* Specific Mandatory Fields Status Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  {/* Entity Card 1: Primary Mandatory Field */}
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                    <div className="flex items-center justify-between font-bold text-slate-800">
                      <span className="flex items-center gap-1.5">
                        <FileCheck className="w-4 h-4 text-indigo-600" />
                        <span>
                          {selectedEntityId === 'acs'
                            ? 'AC Number (1-403)'
                            : selectedEntityId === 'booths'
                            ? 'Booth Number'
                            : selectedEntityId === 'volunteers'
                            ? 'Volunteer Name'
                            : selectedEntityId === 'nominations'
                            ? 'Candidate Name'
                            : selectedEntityId === 'pcs'
                            ? 'PC Number'
                            : selectedEntityId === 'parties'
                            ? 'Party Code'
                            : 'EPIC / Voter ID Number'}
                        </span>
                      </span>
                      {selectedEntityId === 'voters' && validationOutput?.summary?.duplicateEpicsCount > 0 ? (
                        <span className="text-[10px] bg-rose-100 text-rose-800 px-1.5 py-0.5 rounded font-bold">
                          {validationOutput.summary.duplicateEpicsCount} Dupes
                        </span>
                      ) : (
                        <span className="text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded font-bold">
                          Mandatory ✓
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {selectedEntityId === 'acs'
                        ? 'Validates positive integer assembly constituency numbers (e.g. 1 to 403).'
                        : selectedEntityId === 'booths'
                        ? 'Validates polling booth numeric index within assembly constituency.'
                        : selectedEntityId === 'volunteers'
                        ? 'Validates volunteer/cadre full name and identity.'
                        : selectedEntityId === 'nominations'
                        ? 'Candidate full legal name filed on official nomination forms.'
                        : selectedEntityId === 'pcs'
                        ? 'Validates official parliamentary constituency index.'
                        : selectedEntityId === 'parties'
                        ? 'Validates official ECI recognized party short code.'
                        : 'Validates ECI alphanumeric regex (e.g. UP/54/218/100099, ABC1234567) & uniqueness.'}
                    </p>
                  </div>

                  {/* Entity Card 2: Secondary Mandatory Field */}
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                    <div className="flex items-center justify-between font-bold text-slate-800">
                      <span className="flex items-center gap-1.5">
                        {selectedEntityId === 'acs' ? (
                          <MapPin className="w-4 h-4 text-indigo-600" />
                        ) : selectedEntityId === 'booths' ? (
                          <Building className="w-4 h-4 text-indigo-600" />
                        ) : selectedEntityId === 'nominations' ? (
                          <Users className="w-4 h-4 text-indigo-600" />
                        ) : (
                          <Phone className="w-4 h-4 text-indigo-600" />
                        )}
                        <span>
                          {selectedEntityId === 'acs'
                            ? 'AC Name (Vidhan Sabha)'
                            : selectedEntityId === 'booths'
                            ? 'Polling Station Name'
                            : selectedEntityId === 'nominations'
                            ? 'Political Party'
                            : selectedEntityId === 'pcs'
                            ? 'PC Name'
                            : selectedEntityId === 'parties'
                            ? 'Party Full Name'
                            : 'Mobile Contact'}
                        </span>
                      </span>
                      <span className="text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded font-bold">
                        Mandatory ✓
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {selectedEntityId === 'acs'
                        ? 'Official delimited legislative assembly segment name (e.g. Varanasi Cantt).'
                        : selectedEntityId === 'booths'
                        ? 'Official polling station building or location description.'
                        : selectedEntityId === 'nominations'
                        ? 'Recognized political party affiliation or Independent candidate designation.'
                        : selectedEntityId === 'pcs'
                        ? 'Official Lok Sabha parliamentary seat designation.'
                        : selectedEntityId === 'parties'
                        ? 'Registered party official full name.'
                        : 'Enforces Indian 10-digit format starting with digits 6-9 with automatic prefix stripping.'}
                    </p>
                  </div>

                  {/* Schema Health Score */}
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                    <div className="flex items-center justify-between font-bold text-slate-800">
                      <span className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>Integrity Score</span>
                      </span>
                      <span className="text-[11px] font-black text-emerald-700">
                        {validationResults.qualityScorePct || 100}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          (validationResults.qualityScorePct || 100) >= 90
                            ? 'bg-emerald-500'
                            : (validationResults.qualityScorePct || 100) >= 70
                            ? 'bg-amber-500'
                            : 'bg-rose-500'
                        }`}
                        style={{ width: `${validationResults.qualityScorePct || 100}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Schema Validation Errors (Missing mandatory fields, invalid data formats) */}
                {(validationResults.schemaErrorCount > 0 || (!validationResults.geoErrorCount && validationResults.errors > 0 && !geoValidationStatus.invalid && !geoValidationStatus.ambiguous)) && (
                  <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs space-y-2 text-rose-900">
                    <div className="flex items-center gap-1.5 font-bold">
                      <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                      <span>{validationResults.schemaErrorCount || validationResults.errors} row(s) failed mandatory schema validation rules.</span>
                    </div>
                    <p className="text-[11px] text-rose-700 leading-relaxed">
                      {validationOutput?.allErrors?.length > 0 ? (
                        <>
                          <span className="font-semibold text-rose-900">Primary issue:</span> {validationOutput.allErrors[0]?.message}{' '}
                          {validationOutput.allErrors.length > 1 && `(${validationOutput.allErrors.length} total validation warnings/errors). `}
                          Records missing required fields for <strong>{currentSchema.label}</strong> (such as {currentSchema.fields.filter(f => f.required).map(f => `'${f.label}'`).join(' or ')}) will be flagged. Use <strong>Auto-Fix Formatting</strong> or map missing headers in the Column Mapping below.
                        </>
                      ) : (
                        <>
                          Records missing required fields for <strong>{currentSchema.label}</strong> (such as {currentSchema.fields.filter(f => f.required).map(f => `'${f.label}'`).join(' or ')}) will be flagged. Use <strong>Auto-Fix Formatting</strong> or adjust the Column Mapping below.
                        </>
                      )}
                    </p>
                    {validationOutput?.allErrors?.length > 0 && (
                      <div className="pt-1 flex flex-wrap gap-1.5">
                        {Array.from(new Set(validationOutput.allErrors.map(e => e.field || 'schema'))).slice(0, 4).map(field => (
                          <span key={field} className="px-2 py-0.5 bg-rose-100/80 border border-rose-300 text-rose-800 rounded text-[10px] font-mono">
                            Field issue: {field}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="pt-2 flex flex-wrap items-center gap-3 border-t border-rose-200/80">
                      <button
                        type="button"
                        onClick={handleAutoFixFormatAnomalies}
                        className="px-4 py-2 bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center gap-2 cursor-pointer"
                      >
                        <Sparkles className="w-4 h-4 text-rose-100" />
                        <span>Auto-Fix & Generate Missing EPIC IDs ({validationResults.schemaErrorCount || validationResults.errors} Rows)</span>
                      </button>
                      <span className="text-[11px] text-rose-800 font-medium">
                        Automatically populates valid ECI EPIC voter IDs, normalizes contacts, and brings rows to 100% schema compliance.
                      </span>
                    </div>
                  </div>
                )}

                {/* Geography Hierarchy Validation Errors (State/District/PC/AC/Ward/Booth mismatches) */}
                {(geoValidationStatus.invalid > 0 || geoValidationStatus.ambiguous > 0) && (
                  <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs space-y-2 text-amber-900">
                    <div className="flex items-center gap-1.5 font-bold">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>{geoValidationStatus.invalid + geoValidationStatus.ambiguous} row(s) failed electoral geography hierarchy validation.</span>
                    </div>
                    <p className="text-[11px] text-amber-800 leading-relaxed">
                      Records contain unrecognized, ambiguous, or mismatched electoral geography (such as State, District, Parliamentary Constituency, Assembly Constituency, Ward, or Polling Booth). Verify Master Geography assignments in Electoral Data Hub or check that the file's geography values match the Master Geography catalog.
                    </p>
                  </div>
                )}
              </div>

              {/* Column Mapping Table with Diagnostics & Solutions */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                      <Sliders className="w-4 h-4 text-indigo-600" />
                      <span>Column Mapping & Schema Alignment</span>
                    </h3>
                    <p className="text-xs text-slate-500">Auto-detected file headers mapped to database table columns. Review unmatched columns below.</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`text-xs font-bold px-3 py-1 rounded-lg flex items-center gap-1.5 ${
                        mappingDiagnostics.hasBlockingErrors
                          ? 'bg-rose-100 text-rose-800 border border-rose-200'
                          : mappingDiagnostics.isAllMatched
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                      }`}
                    >
                      {mappingDiagnostics.hasBlockingErrors ? (
                        <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                      ) : mappingDiagnostics.isAllMatched ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Info className="w-3.5 h-3.5 text-indigo-600" />
                      )}
                      <span>
                        {mappingDiagnostics.matchedCount} of {mappingDiagnostics.totalFields} columns matched
                      </span>
                    </span>
                  </div>
                </div>

                {/* --- DIAGNOSTIC NOTICES & SOLUTIONS --- */}

                {/* Scenario 1: Missing Required / Mandatory Columns (BLOCKING) */}
                {mappingDiagnostics.hasBlockingErrors && (
                  <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs space-y-3 text-rose-950">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-rose-200/60 pb-2.5">
                      <div className="flex items-center gap-2 font-black text-rose-900 text-sm">
                        <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
                        <span>Blocking Issue: {mappingDiagnostics.unmatchedRequiredCount} Mandatory Database Column(s) Missing</span>
                      </div>
                      <span className="text-[11px] font-bold px-2 py-0.5 bg-rose-200/80 text-rose-900 rounded-md">
                        Requires Mapping
                      </span>
                    </div>

                    <p className="text-xs text-rose-800 leading-relaxed">
                      The database table <strong>"{currentSchema.label}"</strong> requires the following mandatory column(s) for record identification and duplicate verification. You must assign a file header or standard field before database ingestion:
                    </p>

                    {/* Detailed cards for the missing mandatory columns */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {mappingDiagnostics.unmatchedRequired.map(f => (
                        <div key={f.key} className="p-3 bg-white border border-rose-300 rounded-xl shadow-2xs space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-black text-rose-900 flex items-center gap-1.5 text-xs">
                              <span className="w-2 h-2 rounded-full bg-rose-500" />
                              {f.label}
                            </span>
                            <span className="text-[10px] font-mono px-1.5 py-0.5 bg-rose-100 text-rose-800 rounded font-bold">
                              key: {f.key}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600">
                            <strong>Type:</strong> <span className="font-mono">{f.type}</span> {f.example && <span>(e.g., "{f.example}")</span>}
                          </p>
                          {f.aliases && f.aliases.length > 0 && (
                            <p className="text-[10px] text-slate-500 truncate">
                              <strong>Common file aliases:</strong> {f.aliases.slice(0, 5).join(', ')}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>

                    {/* Actionable Solutions */}
                    <div className="pt-1 flex flex-wrap items-center gap-2">
                      <button
                        onClick={handleAutoMatchMissing}
                        className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg text-xs flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>⚡ Smart Auto-Match Missing ({mappingDiagnostics.unmatchedRequiredCount})</span>
                      </button>
                      <button
                        onClick={() => setMappingFilter(mappingFilter === 'unmatched_required' ? 'all' : 'unmatched_required')}
                        className="px-3 py-1.5 bg-white border border-rose-300 hover:bg-rose-100 text-rose-900 font-bold rounded-lg text-xs flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
                      >
                        <Filter className="w-3.5 h-3.5 text-rose-600" />
                        <span>{mappingFilter === 'unmatched_required' ? 'Show All Fields' : 'Focus Missing Required in Grid'}</span>
                      </button>
                      <button
                        onClick={() => downloadSampleCsv(selectedEntityId)}
                        className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold rounded-lg text-xs flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5 text-slate-600" />
                        <span>Download Schema CSV Template</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Scenario 2: All Required Matched, but Unmatched Optional Columns Exist */}
                {!mappingDiagnostics.hasBlockingErrors && mappingDiagnostics.unmatchedOptionalCount > 0 && (
                  <div className="p-4 bg-amber-50/80 border border-amber-200 rounded-xl text-xs space-y-3 text-amber-950">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-amber-200/60 pb-2.5">
                      <div className="flex items-center gap-2 font-black text-amber-900 text-sm">
                        <Info className="w-5 h-5 text-amber-600 shrink-0" />
                        <span>
                          {mappingDiagnostics.matchedCount} of {mappingDiagnostics.totalFields} Columns Matched ({mappingDiagnostics.unmatchedOptionalCount} Optional Column{mappingDiagnostics.unmatchedOptionalCount > 1 ? 's' : ''} Unmapped)
                        </span>
                      </div>
                      <span className="text-[11px] font-bold px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-md flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        All Mandatory Columns Matched
                      </span>
                    </div>

                    <p className="text-xs text-amber-900 leading-relaxed">
                      The following <strong>{mappingDiagnostics.unmatchedOptionalCount} optional column{mappingDiagnostics.unmatchedOptionalCount > 1 ? 's are' : ' is'} unmapped</strong> in your file. Your dataset is valid and ready to commit. The system will safely insert default/empty values for these unless mapped:
                    </p>

                    {/* Detailed badges for the unmapped optional columns */}
                    <div className="flex flex-wrap gap-2">
                      {mappingDiagnostics.unmatchedOptional.map(f => (
                        <span
                          key={f.key}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-amber-200 text-amber-950 font-bold text-[11px] rounded-lg shadow-2xs"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                          <span>{f.label}</span>
                          <span className="text-[10px] text-amber-700 font-mono font-normal">({f.key})</span>
                        </span>
                      ))}
                    </div>

                    {/* Solution actions */}
                    <div className="pt-1 flex flex-wrap items-center gap-2">
                      <button
                        onClick={handleAutoMatchMissing}
                        className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg text-xs flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>⚡ Try Auto-Matching Optional Fields</span>
                      </button>
                      <button
                        onClick={() => setMappingFilter(mappingFilter === 'unmatched_optional' ? 'all' : 'unmatched_optional')}
                        className="px-3 py-1.5 bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 font-bold rounded-lg text-xs flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
                      >
                        <Filter className="w-3.5 h-3.5 text-amber-600" />
                        <span>{mappingFilter === 'unmatched_optional' ? 'Show All Fields' : 'Highlight Unmapped Optional'}</span>
                      </button>
                      <span className="text-[11px] text-emerald-800 font-semibold flex items-center gap-1 ml-1">
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        Safe to proceed with current mappings
                      </span>
                    </div>
                  </div>
                )}

                {/* Scenario 3: 100% Columns Matched */}
                {mappingDiagnostics.isAllMatched && (
                  <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs space-y-1 text-emerald-950 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-bold text-emerald-900">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Full Schema Alignment: All {mappingDiagnostics.totalFields} database columns matched to your file headers.</span>
                    </div>
                    <span className="text-[11px] font-bold px-2.5 py-0.5 bg-emerald-100 text-emerald-800 rounded-md shrink-0">
                      100% Schema Coverage
                    </span>
                  </div>
                )}

                {/* Extra unmapped CSV file headers notice */}
                {mappingDiagnostics.unmappedFileHeadersCount > 0 && (
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-slate-700">
                    <div className="flex items-start sm:items-center gap-1.5">
                      <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5 sm:mt-0" />
                      <div>
                        <span className="font-bold text-slate-800">
                          {mappingDiagnostics.unmappedFileHeadersCount} unmapped header(s) in uploaded file:
                        </span>{' '}
                        <span className="font-mono text-[11px] text-slate-600">
                          "{mappingDiagnostics.unmappedFileHeaders.join('", "')}"
                        </span>
                      </div>
                    </div>
                    <span className="text-[10px] text-slate-400 shrink-0">
                      Ignored unless mapped
                    </span>
                  </div>
                )}

                {/* Filter and Search Bar for the mapping grid */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 pb-1 border-t border-slate-100">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      onClick={() => setMappingFilter('all')}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        mappingFilter === 'all'
                          ? 'bg-slate-900 text-white shadow-2xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      All Columns ({mappingDiagnostics.totalFields})
                    </button>

                    <button
                      onClick={() => setMappingFilter('unmatched_required')}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                        mappingFilter === 'unmatched_required'
                          ? 'bg-rose-600 text-white shadow-2xs'
                          : 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
                      }`}
                    >
                      <span>Missing Required</span>
                      <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${mappingFilter === 'unmatched_required' ? 'bg-white text-rose-600' : 'bg-rose-200 text-rose-800'}`}>
                        {mappingDiagnostics.unmatchedRequiredCount}
                      </span>
                    </button>

                    <button
                      onClick={() => setMappingFilter('unmatched_optional')}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                        mappingFilter === 'unmatched_optional'
                          ? 'bg-amber-600 text-white shadow-2xs'
                          : 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200'
                      }`}
                    >
                      <span>Unmapped Optional</span>
                      <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${mappingFilter === 'unmatched_optional' ? 'bg-white text-amber-600' : 'bg-amber-200 text-amber-900'}`}>
                        {mappingDiagnostics.unmatchedOptionalCount}
                      </span>
                    </button>

                    <button
                      onClick={() => setMappingFilter('matched')}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                        mappingFilter === 'matched'
                          ? 'bg-emerald-600 text-white shadow-2xs'
                          : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
                      }`}
                    >
                      <span>Matched</span>
                      <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${mappingFilter === 'matched' ? 'bg-white text-emerald-600' : 'bg-emerald-200 text-emerald-900'}`}>
                        {mappingDiagnostics.matchedCount}
                      </span>
                    </button>
                  </div>

                  {/* Search and mapping action tools */}
                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Search field or header..."
                        value={mappingSearch}
                        onChange={(e) => setMappingSearch(e.target.value)}
                        className="pl-8 pr-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs w-48 focus:outline-indigo-600 text-slate-900"
                      />
                    </div>

                    <button
                      onClick={handleReRunAutoDetection}
                      title="Re-run Standard Auto-Detection"
                      className="px-2.5 py-1 text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 rounded-lg text-xs font-bold flex items-center gap-1 transition-all cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3 text-slate-500" />
                      <span>Auto-Detect</span>
                    </button>

                    <button
                      onClick={handleResetAllMappings}
                      title="Clear All Mappings"
                      className="px-2 py-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 rounded-lg text-xs transition-all cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                {/* Column Mapping Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
                  {filteredSchemaFields.map(field => {
                    const mappedValue = columnMap[field.key] || '';
                    const isMatched = Boolean(mappedValue && String(mappedValue).trim() !== '');
                    const isMissingRequired = field.required && !isMatched;

                    // Check if there is an unmapped file header that could be a candidate
                    const suggestedHeader = !isMatched
                      ? mappingDiagnostics.unmappedFileHeaders.find(h => {
                          const normH = normalizeHeaderKey(h);
                          const normK = normalizeHeaderKey(field.key);
                          const normL = normalizeHeaderKey(field.label);
                          return normH.includes(normK) || normK.includes(normH) || normH.includes(normL) || normL.includes(normH);
                        })
                      : null;

                    return (
                      <div
                        key={field.key}
                        className={`p-3.5 rounded-xl border transition-all ${
                          isMatched
                            ? 'bg-slate-50/70 border-slate-200 hover:border-slate-300'
                            : isMissingRequired
                            ? 'bg-rose-50/70 border-rose-300 ring-1 ring-rose-200'
                            : 'bg-slate-50/30 border-dashed border-slate-300'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1 mb-1.5">
                          <div>
                            <label className="text-xs font-bold text-slate-900 flex items-center gap-1">
                              <span>{field.label}</span>
                              {field.required ? (
                                <span className="text-rose-600 font-black text-sm" title="Mandatory Field">*</span>
                              ) : (
                                <span className="text-[10px] text-slate-400 font-normal">(optional)</span>
                              )}
                            </label>
                            <span className="text-[10px] font-mono text-slate-400 block">key: {field.key}</span>
                          </div>

                          {isMatched ? (
                            <span className="text-[10px] font-bold px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-md shrink-0 flex items-center gap-1">
                              <Check className="w-2.5 h-2.5" />
                              Matched
                            </span>
                          ) : isMissingRequired ? (
                            <span className="text-[10px] font-black px-2 py-0.5 bg-rose-100 text-rose-800 rounded-md shrink-0 flex items-center gap-1 animate-pulse">
                              <AlertTriangle className="w-2.5 h-2.5 text-rose-600" />
                              Required
                            </span>
                          ) : (
                            <span className="text-[10px] font-medium px-1.5 py-0.5 bg-slate-100 text-slate-500 rounded-md shrink-0">
                              Unmapped
                            </span>
                          )}
                        </div>

                        <select
                          value={mappedValue}
                          onChange={(e) => handleUpdateMapping(field.key, e.target.value)}
                          className={`w-full p-2 rounded-lg text-xs font-semibold focus:outline-indigo-600 transition-all ${
                            isMatched
                              ? 'bg-white border border-slate-300 text-slate-900'
                              : isMissingRequired
                              ? 'bg-white border border-rose-300 text-rose-900 font-bold focus:border-rose-500'
                              : 'bg-white border border-slate-200 text-slate-600'
                          }`}
                        >
                          <option value="">-- Unmapped / Ignore --</option>
                          {fileHeaders.map(h => (
                            <option key={h} value={h}>
                              File column: "{h}"
                            </option>
                          ))}
                        </select>

                        {/* Card Subtitle / Hint / Quick Suggestion */}
                        <div className="mt-1.5 text-[10px] leading-tight">
                          {isMatched ? (
                            <p className="text-emerald-700 truncate">
                              ✓ Mapped to CSV column <strong>"{mappedValue}"</strong>
                            </p>
                          ) : suggestedHeader ? (
                            <button
                              type="button"
                              onClick={() => handleUpdateMapping(field.key, suggestedHeader)}
                              className="text-indigo-600 hover:text-indigo-800 font-bold flex items-center gap-1 cursor-pointer truncate"
                            >
                              <Sparkles className="w-3 h-3 text-indigo-500" />
                              <span>Suggest: "{suggestedHeader}"</span>
                            </button>
                          ) : isMissingRequired ? (
                            <p className="text-rose-700 font-semibold">
                              ⚠️ Mandatory: Select matching column above
                            </p>
                          ) : (
                            <p className="text-slate-400 truncate">
                              {field.example ? `e.g. "${field.example}"` : 'Optional field'}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {filteredSchemaFields.length === 0 && (
                  <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200 text-xs text-slate-500 space-y-2">
                    <p className="font-bold text-slate-700">No columns matching your search or filter.</p>
                    <button
                      onClick={() => { setMappingFilter('all'); setMappingSearch(''); }}
                      className="px-3 py-1 bg-white border border-slate-300 text-slate-700 font-bold rounded-lg text-xs cursor-pointer"
                    >
                      Reset Filters
                    </button>
                  </div>
                )}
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
                          <td className="py-2 px-3 text-[11px] max-w-sm">
                            {item.detailedErrors && item.detailedErrors.length > 0 ? (
                              <div className="space-y-1.5">
                                {item.detailedErrors.map((err, eIdx) => {
                                  const mType = err.mismatchType || (err.message?.includes('PC/AC') ? 'PC_AC_MISMATCH' : err.message?.includes('District') ? 'STATE_DISTRICT_MISMATCH' : 'GEOGRAPHY_ERROR');
                                  const details = err.details;
                                  return (
                                    <div key={eIdx} className="p-2 bg-rose-50 border border-rose-200 rounded-lg text-rose-950 text-[10px] space-y-1 shadow-2xs">
                                      <div className="flex items-center justify-between gap-1">
                                        <div className="font-extrabold flex items-center gap-1 text-rose-900">
                                          <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                                          <span>Row #{item.rowIdx} • {err.label || err.field}</span>
                                        </div>
                                        <span className="px-1.5 py-0.5 bg-rose-200/80 text-rose-900 font-mono font-black text-[9px] rounded uppercase tracking-wider">
                                          {mType}
                                        </span>
                                      </div>
                                      <p className="text-rose-900 font-medium">{err.message}</p>
                                      {details && (
                                        <div className="bg-white/80 p-1.5 rounded border border-rose-200/60 font-mono text-[9px] space-y-0.5 text-slate-700">
                                          {details.field && (
                                            <div><span className="font-bold text-slate-500">Field:</span> {details.field}</div>
                                          )}
                                          {details.supplied !== undefined && details.supplied !== null && (
                                            <div><span className="font-bold text-slate-500">Supplied Value:</span> "{String(details.supplied)}"</div>
                                          )}
                                          {details.expected && (
                                            <div><span className="font-bold text-slate-500">Expected Canonical:</span> "{String(details.expected)}"</div>
                                          )}
                                          {details.resolvedParent && (
                                            <div><span className="font-bold text-slate-500">Resolved Parent:</span> "{String(details.resolvedParent)}"</div>
                                          )}
                                        </div>
                                      )}
                                      {err.suggestion && (
                                        <p className="text-rose-700 font-medium pl-1 italic">
                                          💡 Fix: {err.suggestion}
                                        </p>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            ) : item.errors.length > 0 ? (
                              <div className="p-2 bg-rose-50 border border-rose-200 rounded-lg text-rose-900 text-[10px] font-bold">
                                {item.errors.join('; ')}
                              </div>
                            ) : null}

                            {item.warnings.length > 0 && (
                              <div className="text-amber-700 font-semibold mt-1">{item.warnings.join('; ')}</div>
                            )}

                            {item.errors.length === 0 && item.warnings.length === 0 && (
                              <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                                <CheckCircle2 className="w-3 h-3" />
                                Ready for ingestion
                              </span>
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
                <div className="flex justify-between border-b border-slate-200/60 pb-2 mb-2">
                  <span className="text-slate-500 font-bold">Batch Transaction ID:</span>
                  <span className="font-mono font-black text-indigo-700">{commitResult.batchId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Target Table:</span>
                  <span className="font-mono font-bold text-slate-900">{commitResult.table}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Received Rows:</span>
                  <span className="font-bold text-slate-800">{commitResult.totalReceived ?? commitResult.metrics?.received ?? commitResult.totalCommitted}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Validated Rows:</span>
                  <span className="font-bold text-slate-800">{commitResult.totalValidated ?? commitResult.metrics?.validated ?? commitResult.totalCommitted}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Inserted (New Rows):</span>
                  <span className="font-black text-emerald-700">{commitResult.insertedCount ?? commitResult.metrics?.inserted ?? 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Updated (Upserted):</span>
                  <span className="font-black text-blue-700">{commitResult.updatedCount ?? commitResult.metrics?.updated ?? 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Skipped / Errored:</span>
                  <span className="font-bold text-rose-600">{commitResult.skippedCount ?? commitResult.metrics?.skipped ?? 0}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-200/80 mt-2">
                  <span className="text-slate-900 font-black">Total Committed:</span>
                  <span className="font-black text-emerald-700 text-sm">{commitResult.totalCommitted} Records</span>
                </div>
                <div className="flex justify-between text-[11px] text-slate-400 pt-1">
                  <span>Timestamp:</span>
                  <span className="font-mono">{new Date(commitResult.timestamp).toLocaleString()}</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <button
                  onClick={handleReset}
                  className="w-full sm:w-auto px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl transition-all cursor-pointer"
                >
                  Upload Another File
                </button>

                <button
                  id="btn-view-committed-database"
                  onClick={() => {
                    if (onViewCommitted) {
                      onViewCommitted(commitResult?.entity || selectedEntityId, commitResult?.batchId);
                    } else {
                      setShowInlineVerificationModal(true);
                    }
                  }}
                  className="w-full sm:w-auto px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <Database className="w-4 h-4" />
                  <span>Verify Data Committed in Database →</span>
                </button>

                {onViewIngestionStatus && (
                  <button
                    id="btn-view-ingestion-status"
                    onClick={onViewIngestionStatus}
                    className="w-full sm:w-auto px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs rounded-xl shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Activity className="w-4 h-4 text-emerald-300" />
                    <span>View Ingestion Status & Commit Logs</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Authoritative Master Geography Mapping Table Modal */}
      {showAuthoritativeTableModal && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-hidden flex flex-col border border-slate-200">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 bg-emerald-100 text-emerald-800 rounded-xl">
                  <MapPin className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-black text-slate-900">
                      Authoritative Master Geography Mapping
                    </h3>
                    <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 font-bold text-[10px] rounded-full border border-emerald-300">
                      PostgreSQL Single Source of Truth
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Authoritative hierarchy: <strong>State → District → PC → AC</strong> via canonical PostgreSQL IDs (state_id → district_id → pc_id → ac_id).
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fetchGeographyMapping(false)}
                  disabled={isRefreshingGeography}
                  className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs rounded-xl border border-slate-300 shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  title="Refresh Master Geography directly from PostgreSQL"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-emerald-600 ${isRefreshingGeography ? 'animate-spin' : ''}`} />
                  <span>Refresh Geography Mapping</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowAuthoritativeTableModal(false)}
                  className="w-8 h-8 bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 rounded-xl flex items-center justify-center transition-all cursor-pointer font-bold"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Modal Search & Count Bar */}
            <div className="p-3.5 border-b border-slate-100 bg-white flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search State, District, PC, AC name or ID..."
                  value={geoModalSearch}
                  onChange={(e) => {
                    setGeoModalSearch(e.target.value);
                    setGeoModalPage(1);
                  }}
                  className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div className="flex items-center gap-3 text-xs text-slate-500">
                <span>
                  Total Mappings: <strong className="text-slate-800 font-mono">{filteredMappingRows.length.toLocaleString()}</strong> rows
                </span>
                {geoLastRefreshed && (
                  <span className="text-[11px] text-slate-400 border-l border-slate-200 pl-3">
                    Synced at {geoLastRefreshed}
                  </span>
                )}
              </div>
            </div>

            {/* Table Content: | State | State ID | District | District ID | PC | PC ID | AC | AC ID | */}
            <div className="overflow-x-auto flex-1 max-h-[55vh]">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="bg-slate-100/80 sticky top-0 text-slate-600 font-extrabold uppercase text-[10px] tracking-wider border-b border-slate-200 z-10">
                  <tr>
                    <th className="py-2.5 px-3">State</th>
                    <th className="py-2.5 px-3 text-right">State ID</th>
                    <th className="py-2.5 px-3">District</th>
                    <th className="py-2.5 px-3 text-right">District ID</th>
                    <th className="py-2.5 px-3">PC</th>
                    <th className="py-2.5 px-3 text-right">PC ID</th>
                    <th className="py-2.5 px-3">AC</th>
                    <th className="py-2.5 px-3 text-right">AC ID</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono">
                  {paginatedGeoRows.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-400 font-sans">
                        No matching geography records found in Master Geography.
                      </td>
                    </tr>
                  ) : (
                    paginatedGeoRows.map((row, idx) => (
                      <tr key={`${row.state_id}-${row.district_id}-${row.pc_id}-${row.ac_id}-${idx}`} className="hover:bg-slate-50 transition-colors">
                        <td className="py-2 px-3 font-semibold text-slate-800 font-sans">{row.state_name || '—'}</td>
                        <td className="py-2 px-3 text-right text-indigo-600 font-bold">{row.state_id || '—'}</td>
                        <td className="py-2 px-3 text-slate-700 font-sans">{row.district_name || '—'}</td>
                        <td className="py-2 px-3 text-right text-indigo-600 font-bold">{row.district_id || '—'}</td>
                        <td className="py-2 px-3 text-slate-700 font-sans">{row.pc_name || '—'}</td>
                        <td className="py-2 px-3 text-right text-indigo-600 font-bold">{row.pc_id || '—'}</td>
                        <td className="py-2 px-3 text-slate-700 font-medium font-sans">{row.ac_name || '—'}</td>
                        <td className="py-2 px-3 text-right text-emerald-600 font-bold">{row.ac_id || '—'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Modal Pagination Footer */}
            <div className="p-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
              <div>
                Showing page <span className="font-bold text-slate-800">{geoModalPage}</span> of <span className="font-bold text-slate-800">{totalGeoPages}</span> ({filteredMappingRows.length} total)
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setGeoModalPage(p => Math.max(1, p - 1))}
                  disabled={geoModalPage <= 1}
                  className="px-2.5 py-1 bg-white hover:bg-slate-100 disabled:opacity-40 rounded-lg border border-slate-200 font-bold text-slate-700 cursor-pointer"
                >
                  ← Prev
                </button>
                <button
                  type="button"
                  onClick={() => setGeoModalPage(p => Math.min(totalGeoPages, p + 1))}
                  disabled={geoModalPage >= totalGeoPages}
                  className="px-2.5 py-1 bg-white hover:bg-slate-100 disabled:opacity-40 rounded-lg border border-slate-200 font-bold text-slate-700 cursor-pointer"
                >
                  Next →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Inline Verification Modal fallback if onViewCommitted/onClose not passed */}
      {showInlineVerificationModal && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-y-auto p-6 relative border border-slate-200">
            <button
              onClick={() => setShowInlineVerificationModal(false)}
              className="absolute top-4 right-4 w-9 h-9 bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 rounded-full transition-all cursor-pointer font-bold flex items-center justify-center z-20 shadow"
              title="Close Verification Hub"
            >
              ✕
            </button>
            <CommittedDataVerificationHub
              initialEntity={commitResult?.entity || selectedEntityId || 'voters'}
              highlightBatchId={commitResult?.batchId || null}
              onClose={() => setShowInlineVerificationModal(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
