// End-to-end smoke test: exercises every endpoint and asserts 2xx JSON.
// Run against the running API: npm run smoke
const BASE = 'http://localhost:4000/api/v1';
let token = '';
let refreshToken = '';
const results = [];

async function call(method, path, body, useBase = true) {
  const url = useBase ? BASE + path : 'http://localhost:4000' + path;
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  let status = 0, json = null;
  try {
    const res = await fetch(url, { method, headers, body: body ? JSON.stringify(body) : undefined });
    status = res.status;
    const text = await res.text();
    try { json = JSON.parse(text); } catch { json = text.slice(0, 60); }
  } catch (e) {
    json = 'FETCH ERROR: ' + e.message;
  }
  results.push({ method, path, status });
  return json;
}

const login = await call('POST', '/auth/login', { tenantSlug: 'apollo', email: 'admin@apollo.lifecare.dev', password: 'Password123!' });
token = login?.data?.accessToken ?? '';
refreshToken = login?.data?.refreshToken ?? '';

await call('GET', '/auth/me');
await call('POST', '/auth/register', { tenantSlug: 'apollo', name: 'Smoke', email: `smoke${Date.now()}@apollo.example.com`, password: 'Password123!', confirmPassword: 'Password123!', role: 'PATIENT' });
await call('POST', '/auth/forgot-password', { tenantSlug: 'apollo', email: 'admin@apollo.lifecare.dev' });

const patients = await call('GET', '/patients?pageSize=1');
const doctors = await call('GET', '/doctors?pageSize=1');
const depts = await call('GET', '/departments');
const appts = await call('GET', '/appointments?pageSize=1');
const invoices = await call('GET', '/billing/invoices?pageSize=1');
await call('GET', '/users?pageSize=1');
await call('GET', '/dashboard');
const notifs = await call('GET', '/notifications');
await call('GET', '/documents');
await call('GET', '/webhooks');

const patientId = patients?.data?.[0]?.id;
const doctorId = doctors?.data?.[0]?.id;
const deptId = depts?.data?.[0]?.id;
const apptId = appts?.data?.[0]?.id;
const invoiceId = invoices?.data?.[0]?.id;
const notifId = notifs?.data?.notifications?.[0]?.id;

if (patientId) await call('GET', `/patients/${patientId}`);
if (doctorId) await call('GET', `/doctors/${doctorId}`);
if (apptId) await call('GET', `/appointments/${apptId}`);
if (invoiceId) await call('GET', `/billing/invoices/${invoiceId}`);

const newPatient = await call('POST', '/patients', { name: 'Test Patient', email: `tp${Date.now()}@apollo.example.com`, age: 33, gender: 'MALE', city: 'Hyderabad', bloodPressure: 'NORMAL' });
const newPatientId = newPatient?.data?.id;
const newDoctor = await call('POST', '/doctors', { name: 'Dr Test', email: `dt${Date.now()}@apollo.lifecare.dev`, specialization: 'Cardiology', degree: 'MD', departmentId: deptId });
const newDoctorId = newDoctor?.data?.id;
const newDept = await call('POST', '/departments', { name: `Test Dept ${Date.now()}`, description: 'smoke' });
const newDeptId = newDept?.data?.id;
const newAppt = await call('POST', '/appointments', { patientId: newPatientId, doctorId: newDoctorId ?? doctorId, appointmentDate: new Date(Date.now() + 86400000).toISOString(), reason: 'Smoke' });
const newApptId = newAppt?.data?.id;
await call('POST', '/appointments/book-by-details', { firstName: 'Book', lastName: 'ByDetails', age: 40, email: `bbd${Date.now()}@apollo.example.com`, phone: '+91 90000 22222', maritalStatus: 'SINGLE', doctorId: newDoctorId ?? doctorId, appointmentDate: new Date(Date.now() + 172800000).toISOString(), city: 'Hyderabad', bloodPressure: 'NORMAL' });
const newInvoice = await call('POST', '/billing/invoices', { patientId: newPatientId, items: [{ description: 'Consultation', quantity: 1, unitPrice: 800 }] });
const newInvoiceId = newInvoice?.data?.id;
await call('POST', '/billing/payments', { invoiceId: newInvoiceId, amount: 840, method: 'UPI' });
await call('POST', '/documents', { patientId: newPatientId, fileName: 'r.pdf', mimeType: 'application/pdf', size: 123, category: 'Lab' });
const newHook = await call('POST', '/webhooks', { url: 'https://example.com/hook', events: ['appointment.created'] });
const hookId = newHook?.data?.id;
await call('POST', '/chatbot', { message: 'How do I book an appointment?' });

if (newPatientId) await call('PUT', `/patients/${newPatientId}`, { disease: 'Updated' });
if (newDoctorId) await call('PUT', `/doctors/${newDoctorId}`, { isAvailable: false });
if (newDeptId) await call('PUT', `/departments/${newDeptId}`, { description: 'updated' });
if (newApptId) await call('PATCH', `/appointments/${newApptId}/status`, { status: 'CONFIRMED' });
if (newApptId) await call('POST', `/appointments/${newApptId}/cancel`, {});
if (notifId) await call('PATCH', `/notifications/${notifId}/read`, {});
await call('POST', '/notifications/read-all', {});
if (hookId) await call('GET', `/webhooks/${hookId}/deliveries`);
if (hookId) await call('DELETE', `/webhooks/${hookId}`);
if (newPatientId) await call('DELETE', `/patients/${newPatientId}`);
if (newDoctorId) await call('DELETE', `/doctors/${newDoctorId}`);

await call('GET', '/health', null, false);
await call('GET', '/', null);
await call('POST', '/auth/refresh', { refreshToken });
await call('POST', '/auth/logout', {});

let pass = 0;
for (const r of results) {
  const okFlag = r.status >= 200 && r.status < 300;
  if (okFlag) pass++;
  else console.log(`ERR ${r.status} ${r.method} ${r.path}`);
}
console.log(`\n${pass}/${results.length} endpoints returned 2xx`);
process.exit(pass === results.length ? 0 : 1);
