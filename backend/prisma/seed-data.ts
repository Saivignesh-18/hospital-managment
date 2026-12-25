/**
 * Realistic, DISTINCT mock data for each of the three hospital tenants.
 * Apollo, Yashoda and Kamineni are real Indian hospital chains, so the data
 * uses Indian names, cities, phone formats and specializations. Every tenant
 * gets its own doctors, patients, departments, medicines and pricing so the
 * app clearly demonstrates genuine multi-tenant isolation.
 */

export interface DoctorSeed {
  name: string;
  specialization: string;
  degree: string;
  dept: string;
  phone: string;
}

export interface PatientSeed {
  name: string;
  gender: 'MALE' | 'FEMALE' | 'OTHER';
  age: number;
  disease: string;
  city: string;
  address: string;
  phone: string;
  bloodPressure: 'LOW' | 'NORMAL' | 'HIGH';
}

export interface MedicineSeed {
  name: string;
  description: string;
  stock: number;
  unitPrice: number;
  supplier: string;
  expiryInMonths: number;
}

export interface TenantSeed {
  slug: string;
  name: string;
  city: string;
  phonePrefix: string;
  departments: string[];
  doctors: DoctorSeed[];
  patients: PatientSeed[];
  medicines: MedicineSeed[];
}

const COMMON_DEPARTMENTS = [
  'Cardiology',
  'Neurology',
  'Orthopedics',
  'Pediatrics',
  'General Medicine',
  'Emergency',
];

// ---------------------------------------------------------------------------
// APOLLO — Hyderabad (Jubilee Hills)
// ---------------------------------------------------------------------------
const apollo: TenantSeed = {
  slug: 'apollo',
  name: 'Apollo',
  city: 'Hyderabad',
  phonePrefix: '+91 40',
  departments: [...COMMON_DEPARTMENTS, 'Oncology', 'Nephrology'],
  doctors: [
    { name: 'Dr. Rajesh Menon', specialization: 'Interventional Cardiology', degree: 'MD, DM (Cardiology)', dept: 'Cardiology', phone: '+91 98480 11234' },
    { name: 'Dr. Priya Nair', specialization: 'Neurology', degree: 'MD, DM (Neuro)', dept: 'Neurology', phone: '+91 98490 22345' },
    { name: 'Dr. Anil Kumar Reddy', specialization: 'Orthopedic Surgery', degree: 'MS (Ortho)', dept: 'Orthopedics', phone: '+91 90000 33456' },
    { name: 'Dr. Sunitha Rao', specialization: 'Pediatrics', degree: 'MD (Pediatrics)', dept: 'Pediatrics', phone: '+91 98851 44567' },
    { name: 'Dr. Venkatesh Iyer', specialization: 'General Medicine', degree: 'MD (Gen Med)', dept: 'General Medicine', phone: '+91 99590 55678' },
    { name: 'Dr. Fatima Sheikh', specialization: 'Medical Oncology', degree: 'MD, DM (Onco)', dept: 'Oncology', phone: '+91 91210 66789' },
    { name: 'Dr. Suresh Babu', specialization: 'Nephrology', degree: 'MD, DM (Nephro)', dept: 'Nephrology', phone: '+91 93910 77890' },
    { name: 'Dr. Lakshmi Prasad', specialization: 'Emergency Medicine', degree: 'MBBS, MEM', dept: 'Emergency', phone: '+91 94400 88901' },
  ],
  patients: [
    { name: 'Ramesh Gupta', gender: 'MALE', age: 54, disease: 'Coronary Artery Disease', city: 'Hyderabad', address: 'Plot 12, Banjara Hills, Hyderabad 500034', phone: '+91 98481 10001', bloodPressure: 'HIGH' },
    { name: 'Anjali Sharma', gender: 'FEMALE', age: 32, disease: 'Migraine', city: 'Hyderabad', address: '4-8-11, Ameerpet, Hyderabad 500016', phone: '+91 98482 10002', bloodPressure: 'NORMAL' },
    { name: 'Karthik Reddy', gender: 'MALE', age: 41, disease: 'Lumbar Disc Prolapse', city: 'Secunderabad', address: '18-2-9, Trimulgherry, Secunderabad 500015', phone: '+91 98483 10003', bloodPressure: 'NORMAL' },
    { name: 'Meena Iyer', gender: 'FEMALE', age: 28, disease: 'Type 2 Diabetes', city: 'Hyderabad', address: '22, Kukatpally, Hyderabad 500072', phone: '+91 98484 10004', bloodPressure: 'HIGH' },
    { name: 'Baby Aarav', gender: 'MALE', age: 4, disease: 'Bronchial Asthma', city: 'Hyderabad', address: '5-6-7, Madhapur, Hyderabad 500081', phone: '+91 98485 10005', bloodPressure: 'NORMAL' },
    { name: 'Sneha Patel', gender: 'FEMALE', age: 47, disease: 'Breast Carcinoma', city: 'Hyderabad', address: '9-1-2, Begumpet, Hyderabad 500016', phone: '+91 98486 10006', bloodPressure: 'NORMAL' },
    { name: 'Mohammed Arif', gender: 'MALE', age: 60, disease: 'Chronic Kidney Disease', city: 'Hyderabad', address: '11-3-4, Charminar, Hyderabad 500002', phone: '+91 98487 10007', bloodPressure: 'HIGH' },
    { name: 'Divya Krishnan', gender: 'FEMALE', age: 35, disease: 'Hypothyroidism', city: 'Hyderabad', address: '3-2-1, Gachibowli, Hyderabad 500032', phone: '+91 98488 10008', bloodPressure: 'LOW' },
    { name: 'Vikram Singh', gender: 'MALE', age: 50, disease: 'Acute Myocardial Infarction', city: 'Hyderabad', address: '7-8-9, Somajiguda, Hyderabad 500082', phone: '+91 98489 10009', bloodPressure: 'HIGH' },
    { name: 'Pooja Desai', gender: 'FEMALE', age: 26, disease: 'Iron Deficiency Anemia', city: 'Hyderabad', address: '1-2-3, Kondapur, Hyderabad 500084', phone: '+91 98490 10010', bloodPressure: 'LOW' },
    { name: 'Harish Chandra', gender: 'MALE', age: 45, disease: 'Osteoarthritis', city: 'Hyderabad', address: '6-6-6, Dilsukhnagar, Hyderabad 500060', phone: '+91 98491 10011', bloodPressure: 'NORMAL' },
    { name: 'Lakshmi Devi', gender: 'FEMALE', age: 58, disease: 'Hypertension', city: 'Hyderabad', address: '8-1-1, Tolichowki, Hyderabad 500008', phone: '+91 98492 10012', bloodPressure: 'HIGH' },
  ],
  medicines: [
    { name: 'Atorvastatin 20mg', description: 'Lipid-lowering statin', stock: 420, unitPrice: 85, supplier: 'Sun Pharma', expiryInMonths: 18 },
    { name: 'Metformin 500mg', description: 'Antidiabetic biguanide', stock: 650, unitPrice: 40, supplier: 'Cipla', expiryInMonths: 24 },
    { name: 'Amlodipine 5mg', description: 'Calcium channel blocker', stock: 380, unitPrice: 55, supplier: 'Dr. Reddy\'s', expiryInMonths: 20 },
    { name: 'Salbutamol Inhaler', description: 'Bronchodilator', stock: 120, unitPrice: 190, supplier: 'Cipla', expiryInMonths: 15 },
    { name: 'Pantoprazole 40mg', description: 'Proton pump inhibitor', stock: 500, unitPrice: 62, supplier: 'Sun Pharma', expiryInMonths: 22 },
  ],
};

// ---------------------------------------------------------------------------
// YASHODA — Secunderabad
// ---------------------------------------------------------------------------
const yashoda: TenantSeed = {
  slug: 'yashoda',
  name: 'Yashoda',
  city: 'Secunderabad',
  phonePrefix: '+91 40',
  departments: [...COMMON_DEPARTMENTS, 'Gastroenterology', 'Pulmonology'],
  doctors: [
    { name: 'Dr. Srinivas Rao', specialization: 'Cardiology', degree: 'MD, DM (Cardio)', dept: 'Cardiology', phone: '+91 99120 21001' },
    { name: 'Dr. Kavya Reddy', specialization: 'Neurology', degree: 'MD, DM (Neuro)', dept: 'Neurology', phone: '+91 99121 21002' },
    { name: 'Dr. Prakash Joshi', specialization: 'Joint Replacement', degree: 'MS (Ortho), FRCS', dept: 'Orthopedics', phone: '+91 99122 21003' },
    { name: 'Dr. Deepa Menon', specialization: 'Neonatology', degree: 'MD, DM (Neonat)', dept: 'Pediatrics', phone: '+91 99123 21004' },
    { name: 'Dr. Arjun Malhotra', specialization: 'Internal Medicine', degree: 'MD (Gen Med)', dept: 'General Medicine', phone: '+91 99124 21005' },
    { name: 'Dr. Ritu Agarwal', specialization: 'Gastroenterology', degree: 'MD, DM (Gastro)', dept: 'Gastroenterology', phone: '+91 99125 21006' },
    { name: 'Dr. Naveen Kumar', specialization: 'Pulmonology', degree: 'MD (Pulm)', dept: 'Pulmonology', phone: '+91 99126 21007' },
    { name: 'Dr. Shalini Verma', specialization: 'Emergency Medicine', degree: 'MBBS, MEM', dept: 'Emergency', phone: '+91 99127 21008' },
  ],
  patients: [
    { name: 'Suresh Yadav', gender: 'MALE', age: 49, disease: 'Atrial Fibrillation', city: 'Secunderabad', address: '2-1-5, Paradise, Secunderabad 500003', phone: '+91 99128 21101', bloodPressure: 'HIGH' },
    { name: 'Rekha Rao', gender: 'FEMALE', age: 38, disease: 'Epilepsy', city: 'Secunderabad', address: '10-2-3, SP Road, Secunderabad 500025', phone: '+91 99129 21102', bloodPressure: 'NORMAL' },
    { name: 'Ganesh Prasad', gender: 'MALE', age: 55, disease: 'Knee Osteoarthritis', city: 'Hyderabad', address: '4-4-4, Marredpally, Secunderabad 500026', phone: '+91 99130 21103', bloodPressure: 'NORMAL' },
    { name: 'Nandini Reddy', gender: 'FEMALE', age: 30, disease: 'GERD', city: 'Secunderabad', address: '7-1-8, Bowenpally, Secunderabad 500011', phone: '+91 99131 21104', bloodPressure: 'NORMAL' },
    { name: 'Baby Ananya', gender: 'FEMALE', age: 2, disease: 'Neonatal Jaundice', city: 'Secunderabad', address: '3-3-3, Tarnaka, Secunderabad 500017', phone: '+91 99132 21105', bloodPressure: 'NORMAL' },
    { name: 'Imran Khan', gender: 'MALE', age: 44, disease: 'COPD', city: 'Hyderabad', address: '9-9-9, Malkajgiri, Secunderabad 500047', phone: '+91 99133 21106', bloodPressure: 'HIGH' },
    { name: 'Swathi Naidu', gender: 'FEMALE', age: 33, disease: 'Ulcerative Colitis', city: 'Secunderabad', address: '5-5-5, Alwal, Secunderabad 500010', phone: '+91 99134 21107', bloodPressure: 'LOW' },
    { name: 'Ravi Teja', gender: 'MALE', age: 27, disease: 'Community Acquired Pneumonia', city: 'Secunderabad', address: '1-1-1, Sainikpuri, Secunderabad 500094', phone: '+91 99135 21108', bloodPressure: 'NORMAL' },
    { name: 'Geetha Kumari', gender: 'FEMALE', age: 52, disease: 'Ischemic Heart Disease', city: 'Secunderabad', address: '6-2-1, Kompally, Secunderabad 500014', phone: '+91 99136 21109', bloodPressure: 'HIGH' },
    { name: 'Aditya Varma', gender: 'MALE', age: 36, disease: 'Migraine with Aura', city: 'Hyderabad', address: '8-8-2, ECIL, Secunderabad 500062', phone: '+91 99137 21110', bloodPressure: 'NORMAL' },
    { name: 'Bhavana Rao', gender: 'FEMALE', age: 41, disease: 'Peptic Ulcer', city: 'Secunderabad', address: '2-2-2, Trimulgherry, Secunderabad 500015', phone: '+91 99138 21111', bloodPressure: 'NORMAL' },
  ],
  medicines: [
    { name: 'Clopidogrel 75mg', description: 'Antiplatelet agent', stock: 300, unitPrice: 95, supplier: 'Lupin', expiryInMonths: 20 },
    { name: 'Levetiracetam 500mg', description: 'Antiepileptic', stock: 210, unitPrice: 140, supplier: 'UCB', expiryInMonths: 18 },
    { name: 'Omeprazole 20mg', description: 'Proton pump inhibitor', stock: 480, unitPrice: 48, supplier: 'Dr. Reddy\'s', expiryInMonths: 24 },
    { name: 'Tiotropium Inhaler', description: 'Long-acting bronchodilator', stock: 90, unitPrice: 620, supplier: 'Boehringer', expiryInMonths: 16 },
    { name: 'Mesalamine 400mg', description: 'Anti-inflammatory (IBD)', stock: 160, unitPrice: 180, supplier: 'Sun Pharma', expiryInMonths: 19 },
  ],
};

// ---------------------------------------------------------------------------
// KAMINENI — LB Nagar, Hyderabad
// ---------------------------------------------------------------------------
const kamineni: TenantSeed = {
  slug: 'kamineni',
  name: 'Kamineni',
  city: 'Hyderabad',
  phonePrefix: '+91 40',
  departments: [...COMMON_DEPARTMENTS, 'Dermatology', 'Urology'],
  doctors: [
    { name: 'Dr. Mahesh Goud', specialization: 'Cardiology', degree: 'MD, DM (Cardio)', dept: 'Cardiology', phone: '+91 91770 31001' },
    { name: 'Dr. Sridevi Rao', specialization: 'Neurology', degree: 'MD, DM (Neuro)', dept: 'Neurology', phone: '+91 91771 31002' },
    { name: 'Dr. Ramana Murthy', specialization: 'Trauma & Orthopedics', degree: 'MS (Ortho)', dept: 'Orthopedics', phone: '+91 91772 31003' },
    { name: 'Dr. Aparna Reddy', specialization: 'Pediatrics', degree: 'MD (Pediatrics)', dept: 'Pediatrics', phone: '+91 91773 31004' },
    { name: 'Dr. Kiran Kumar', specialization: 'General Medicine', degree: 'MD (Gen Med)', dept: 'General Medicine', phone: '+91 91774 31005' },
    { name: 'Dr. Neha Bansal', specialization: 'Dermatology', degree: 'MD (Derma)', dept: 'Dermatology', phone: '+91 91775 31006' },
    { name: 'Dr. Vijay Anand', specialization: 'Urology', degree: 'MS, MCh (Uro)', dept: 'Urology', phone: '+91 91776 31007' },
    { name: 'Dr. Farah Naaz', specialization: 'Emergency Medicine', degree: 'MBBS, MEM', dept: 'Emergency', phone: '+91 91777 31008' },
  ],
  patients: [
    { name: 'Prasad Rao', gender: 'MALE', age: 57, disease: 'Heart Failure', city: 'Hyderabad', address: '3-1-2, LB Nagar, Hyderabad 500074', phone: '+91 91778 31101', bloodPressure: 'HIGH' },
    { name: 'Sushma Reddy', gender: 'FEMALE', age: 34, disease: 'Parkinson\'s Disease', city: 'Hyderabad', address: '5-2-4, Vanasthalipuram, Hyderabad 500070', phone: '+91 91779 31102', bloodPressure: 'NORMAL' },
    { name: 'Naresh Babu', gender: 'MALE', age: 46, disease: 'Fracture Femur', city: 'Hyderabad', address: '7-3-1, Kothapet, Hyderabad 500035', phone: '+91 91780 31103', bloodPressure: 'NORMAL' },
    { name: 'Kavitha Rani', gender: 'FEMALE', age: 29, disease: 'Psoriasis', city: 'Hyderabad', address: '2-4-6, Nagole, Hyderabad 500068', phone: '+91 91781 31104', bloodPressure: 'NORMAL' },
    { name: 'Baby Vihaan', gender: 'MALE', age: 3, disease: 'Acute Gastroenteritis', city: 'Hyderabad', address: '9-1-3, Uppal, Hyderabad 500039', phone: '+91 91782 31105', bloodPressure: 'NORMAL' },
    { name: 'Shankar Reddy', gender: 'MALE', age: 62, disease: 'Benign Prostatic Hyperplasia', city: 'Hyderabad', address: '1-5-9, Dilsukhnagar, Hyderabad 500060', phone: '+91 91783 31106', bloodPressure: 'HIGH' },
    { name: 'Manjula Devi', gender: 'FEMALE', age: 48, disease: 'Eczema', city: 'Hyderabad', address: '4-6-2, Saroornagar, Hyderabad 500035', phone: '+91 91784 31107', bloodPressure: 'NORMAL' },
    { name: 'Vamsi Krishna', gender: 'MALE', age: 31, disease: 'Renal Calculi', city: 'Hyderabad', address: '6-7-8, Hayathnagar, Hyderabad 500070', phone: '+91 91785 31108', bloodPressure: 'NORMAL' },
    { name: 'Padma Latha', gender: 'FEMALE', age: 53, disease: 'Cerebrovascular Accident', city: 'Hyderabad', address: '8-2-5, Malakpet, Hyderabad 500036', phone: '+91 91786 31109', bloodPressure: 'HIGH' },
    { name: 'Arun Teja', gender: 'MALE', age: 25, disease: 'Viral Fever', city: 'Hyderabad', address: '3-3-7, Chaitanyapuri, Hyderabad 500060', phone: '+91 91787 31110', bloodPressure: 'NORMAL' },
    { name: 'Radhika Nair', gender: 'FEMALE', age: 39, disease: 'Hypertension', city: 'Hyderabad', address: '5-8-1, Kothapet, Hyderabad 500035', phone: '+91 91788 31111', bloodPressure: 'HIGH' },
  ],
  medicines: [
    { name: 'Furosemide 40mg', description: 'Loop diuretic', stock: 340, unitPrice: 38, supplier: 'Aventis', expiryInMonths: 18 },
    { name: 'Levodopa-Carbidopa', description: 'Anti-Parkinson agent', stock: 150, unitPrice: 165, supplier: 'Sun Pharma', expiryInMonths: 15 },
    { name: 'Tamsulosin 0.4mg', description: 'Alpha blocker (BPH)', stock: 220, unitPrice: 88, supplier: 'Cipla', expiryInMonths: 20 },
    { name: 'Betamethasone Cream', description: 'Topical corticosteroid', stock: 260, unitPrice: 72, supplier: 'GSK', expiryInMonths: 22 },
    { name: 'Paracetamol 650mg', description: 'Analgesic / antipyretic', stock: 900, unitPrice: 22, supplier: 'Micro Labs', expiryInMonths: 24 },
  ],
};

export const TENANT_SEEDS: TenantSeed[] = [apollo, yashoda, kamineni];
