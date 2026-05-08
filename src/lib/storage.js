const STORAGE_KEYS = {
  companies: "bestillingpro.companies",
  currentCompany: "bestillingpro.currentCompany",
  sectionsByCompany: "bestillingpro.sectionsByCompany",
  staffByCompany: "bestillingpro.staffByCompany",
  currentStaffByCompany: "bestillingpro.currentStaffByCompany",
  productsByCompany: "bestillingpro.productsByCompany",
  ordersByCompany: "bestillingpro.ordersByCompany",
};

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function readCompanyMap(key) {
  const value = readJson(key, {});
  if (Array.isArray(value)) {
    return {};
  }
  return value;
}

export function loadCompanies() {
  return readJson(STORAGE_KEYS.companies, ["Bedrift 1", "Bedrift 2", "Bedrift 3"]);
}

export function saveCompanies(companies) {
  writeJson(STORAGE_KEYS.companies, companies);
}

export function loadCurrentCompany() {
  return readJson(STORAGE_KEYS.currentCompany, "");
}

export function saveCurrentCompany(name) {
  writeJson(STORAGE_KEYS.currentCompany, name);
}

export function loadSections(company) {
  const sectionsByCompany = readCompanyMap(STORAGE_KEYS.sectionsByCompany);
  const sections = sectionsByCompany[company];
  return Array.isArray(sections) && sections.length
    ? sections
    : ["Burger", "Vegetar", "Drikke"];
}

export function saveSections(company, sections) {
  const sectionsByCompany = readCompanyMap(STORAGE_KEYS.sectionsByCompany);
  writeJson(STORAGE_KEYS.sectionsByCompany, {
    ...sectionsByCompany,
    [company]: sections,
  });
}

export function loadStaffList(company) {
  const staffByCompany = readCompanyMap(STORAGE_KEYS.staffByCompany);
  const staff = staffByCompany[company];
  return Array.isArray(staff) && staff.length ? staff : ["Oscar"];
}

export function saveStaffList(company, staffList) {
  const staffByCompany = readCompanyMap(STORAGE_KEYS.staffByCompany);
  writeJson(STORAGE_KEYS.staffByCompany, {
    ...staffByCompany,
    [company]: staffList,
  });
}

export function loadCurrentStaff(company) {
  const currentStaffByCompany = readCompanyMap(STORAGE_KEYS.currentStaffByCompany);
  return currentStaffByCompany[company] || "";
}

export function saveCurrentStaff(company, name) {
  const currentStaffByCompany = readCompanyMap(STORAGE_KEYS.currentStaffByCompany);
  writeJson(STORAGE_KEYS.currentStaffByCompany, {
    ...currentStaffByCompany,
    [company]: name,
  });
}

export function loadProducts(company) {
  const productsByCompany = readCompanyMap(STORAGE_KEYS.productsByCompany);
  return productsByCompany[company] || [];
}

export function saveProducts(company, products) {
  const productsByCompany = readCompanyMap(STORAGE_KEYS.productsByCompany);
  writeJson(STORAGE_KEYS.productsByCompany, {
    ...productsByCompany,
    [company]: products,
  });
}

export function loadOrders(company) {
  const ordersByCompany = readCompanyMap(STORAGE_KEYS.ordersByCompany);
  return ordersByCompany[company] || [];
}

export function saveOrders(company, orders) {
  const ordersByCompany = readCompanyMap(STORAGE_KEYS.ordersByCompany);
  writeJson(STORAGE_KEYS.ordersByCompany, {
    ...ordersByCompany,
    [company]: orders,
  });
}
