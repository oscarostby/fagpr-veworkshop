import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ChevronDown,
  CircleHelp,
  ClipboardList,
  Eye,
  House,
  ImagePlus,
  LogOut,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserRound,
  X,
  Zap,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  loadCompanies,
  loadCurrentCompany,
  loadCurrentStaff,
  loadOrders,
  loadProducts,
  loadSections,
  loadStaffList,
  saveCompanies,
  saveCurrentCompany,
  saveCurrentStaff,
  saveOrders,
  saveProducts,
  saveSections,
  saveStaffList,
} from "@/lib/storage";

const ORDER_STATUSES = ["Ny", "Under arbeid", "Ferdig"];
const SORT_OPTIONS = {
  newest: "Nyeste",
  name: "Navn A-Å",
  priceAsc: "Pris lav-høy",
  priceDesc: "Pris høy-lav",
};
const SCREENS = {
  companyLogin: "companyLogin",
  staffLogin: "staffLogin",
  home: "home",
  orderStart: "orderStart",
  newOrder: "newOrder",
  newProduct: "newProduct",
  quickAdd: "quickAdd",
  help: "help",
  overview: "overview",
};

function createEmptyOrderLine() {
  return {
    id: crypto.randomUUID(),
    name: "",
    quantity: 1,
  };
}

function createEmptyProductForm() {
  return {
    id: "",
    name: "",
    price: "",
    section: "",
    newSection: "",
    note: "",
    image: "",
  };
}

function createEmptyQuickForm() {
  return {
    customer: "",
    note: "",
    selections: {},
  };
}

function createEmptyOrderForm() {
  return {
    customer: "",
    price: "",
    note: "",
    items: [createEmptyOrderLine()],
  };
}

function createEmptyOrderStartForm() {
  return {
    customer: "",
  };
}

function normalizePrice(value) {
  const parsed = Number(String(value).replace(",", ".").trim());
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatCurrency(value) {
  return new Intl.NumberFormat("nb-NO", {
    style: "currency",
    currency: "NOK",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function formatTime(value) {
  return new Intl.DateTimeFormat("nb-NO", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));
}

function generateOrderCode() {
  const now = new Date();
  const datePart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(
    now.getDate(),
  ).padStart(2, "0")}`;
  const randomPart = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `BP-${datePart}-${randomPart}`;
}

function getOrderLabel(order) {
  return order.customer || "Uten navn";
}

function trimFinishedOrders(orders) {
  const finished = orders
    .filter((order) => order.status === "Ferdig")
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 20);
  const kept = new Set(finished.map((order) => order.id));
  return orders.filter((order) => order.status !== "Ferdig" || kept.has(order.id));
}

function buildOrderFromManual(form, staff, company) {
  const items = form.items
    .filter((item) => item.name.trim())
    .map((item) => ({
      id: crypto.randomUUID(),
      name: item.name.trim(),
      quantity: Number(item.quantity) || 1,
      section: "",
      image: "",
      unitPrice: null,
    }));

  return {
    id: crypto.randomUUID(),
    company,
    customer: form.customer.trim(),
    orderCode: generateOrderCode(),
    note: form.note.trim(),
    totalPrice: normalizePrice(form.price),
    status: "Ny",
    takenBy: staff,
    source: "manual",
    items,
    createdAt: new Date().toISOString(),
  };
}

function buildOrderFromProducts(form, products, staff, company) {
  const selectedProducts = products
    .filter((product) => Number(form.selections[product.id] || 0) > 0)
    .map((product) => {
      const quantity = Number(form.selections[product.id]) || 0;
      return {
        id: crypto.randomUUID(),
        productId: product.id,
        name: product.name,
        quantity,
        section: product.section,
        image: product.image || "",
        unitPrice: product.price,
      };
    });

  const totalPrice = selectedProducts.reduce(
    (sum, item) => sum + item.quantity * (item.unitPrice || 0),
    0,
  );

  return {
    id: crypto.randomUUID(),
    company,
    customer: form.customer.trim(),
    orderCode: generateOrderCode(),
    note: form.note.trim(),
    totalPrice,
    status: "Ny",
    takenBy: staff,
    source: "quick-add",
    items: selectedProducts,
    createdAt: new Date().toISOString(),
  };
}

function buildProduct(form, fallbackSection) {
  const price = normalizePrice(form.price);
  const section = form.newSection.trim() || form.section || fallbackSection || "Annet";
  return {
    id: form.id || crypto.randomUUID(),
    name: form.name.trim(),
    price,
    section,
    note: form.note.trim(),
    image: form.image || "",
    createdAt: new Date().toISOString(),
  };
}

function TopBar({ title, onBack, rightAction }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <Button variant="outline" className="h-12 w-12 rounded-2xl p-0" onClick={onBack}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-2xl font-extrabold md:text-3xl">{title}</h1>
      </div>
      {rightAction}
    </div>
  );
}

function BottomAction({ label, icon: Icon, onClick, variant = "default" }) {
  return (
    <div className="sticky bottom-0 z-20 mt-auto border-t border-brand-line/80 bg-brand-surface/96 px-4 pb-4 pt-3 backdrop-blur sm:px-0">
      <div className="mx-auto w-full max-w-xl">
        <Button
          size="lg"
          variant={variant}
          className="h-16 w-full rounded-[24px] text-lg font-bold"
          onClick={onClick}
        >
          <Icon className="mr-3 h-5 w-5" />
          {label}
        </Button>
      </div>
    </div>
  );
}

function HelpButton({ onClick, active = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`fixed bottom-4 right-4 z-30 flex h-14 items-center gap-2 rounded-full border px-4 text-sm font-bold shadow-[0_12px_30px_rgba(15,23,42,0.12)] backdrop-blur transition ${
        active
          ? "border-brand-navy bg-brand-navy text-white"
          : "border-brand-line bg-white/96 text-brand-navy hover:bg-white"
      }`}
    >
      <CircleHelp className="h-5 w-5" />
      Hjelp
    </button>
  );
}

function HomeButton({ title, subtitle, icon: Icon, tone, onClick }) {
  const tones = {
    navy: "border border-brand-navy bg-brand-navy text-white hover:bg-[#0f2b5c]",
    orange: "border border-brand-orange bg-brand-orange text-white hover:bg-[#eb6400]",
    light:
      "border border-brand-line bg-white text-brand-navy hover:bg-slate-50 shadow-[0_18px_40px_rgba(15,23,42,0.08)]",
  };

  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex min-h-28 w-full items-center justify-between rounded-[28px] px-6 py-5 text-left transition active:scale-[0.99] md:min-h-32 md:px-7 ${tones[tone]}`}
    >
      <div className="space-y-1">
        <div className="text-2xl font-extrabold md:text-3xl">{title}</div>
        {subtitle ? (
          <div className={tone === "light" ? "text-sm text-slate-500" : "text-sm text-white/75"}>
            {subtitle}
          </div>
        ) : null}
      </div>
      <div
        className={`flex h-12 w-12 items-center justify-center rounded-2xl md:h-14 md:w-14 ${
          tone === "light" ? "bg-slate-100" : "bg-white/12"
        }`}
      >
        <Icon className="h-7 w-7" />
      </div>
    </button>
  );
}

function ProductChip({ item, compact = false }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-brand-line bg-slate-50 px-3 py-2">
      {item.image ? (
        <img src={item.image} alt={item.name} className="h-10 w-10 rounded-xl object-cover" />
      ) : null}
      <div className="min-w-0">
        <div className="truncate text-sm font-semibold text-slate-700">
          {item.name} x{item.quantity}
        </div>
        {!compact && item.unitPrice ? (
          <div className="text-xs text-slate-500">{formatCurrency(item.unitPrice)}</div>
        ) : null}
      </div>
    </div>
  );
}

function ProductImagePicker({ image, onFileChange }) {
  return (
    <label className="flex h-14 cursor-pointer items-center justify-center rounded-2xl border border-dashed border-brand-line bg-slate-50 px-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-100">
      <input
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => onFileChange(event.target.files?.[0])}
      />
      {image ? (
        <div className="flex items-center gap-2">
          <img src={image} alt="Produkt" className="h-10 w-10 rounded-xl object-cover" />
          <span>Bytt bilde</span>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <ImagePlus className="h-4 w-4" />
          <span>Bilde</span>
        </div>
      )}
    </label>
  );
}

function ManualOrderRow({ item, onChange, onRemove, removable }) {
  return (
    <div className="grid gap-3 md:grid-cols-[1fr_110px_auto]">
      <Input
        value={item.name}
        onChange={(event) => onChange(item.id, "name", event.target.value)}
        placeholder="Produkt"
        className="h-14 text-base"
      />
      <Input
        type="number"
        min="1"
        value={item.quantity}
        onChange={(event) => onChange(item.id, "quantity", event.target.value)}
        placeholder="Antall"
        className="h-14 text-base"
      />
      <Button
        variant="outline"
        className="h-14 rounded-2xl"
        onClick={() => onRemove(item.id)}
        disabled={!removable}
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  );
}

function ProductFilters({
  search,
  onSearchChange,
  sectionFilter,
  onSectionChange,
  sortBy,
  onSortChange,
  sections,
}) {
  return (
    <div className="grid gap-3 md:grid-cols-[1.4fr_1fr_1fr]">
      <div className="relative">
        <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <Input
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Søk etter produkt"
          className="h-12 pl-11"
        />
      </div>
      <div className="relative">
        <select
          value={sectionFilter}
          onChange={(event) => onSectionChange(event.target.value)}
          className="h-12 w-full appearance-none rounded-2xl border border-brand-line bg-white px-4 text-sm text-brand-ink outline-none"
        >
          <option value="Alle">Alle seksjoner</option>
          {sections.map((section) => (
            <option key={section} value={section}>
              {section}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      </div>
      <div className="relative">
        <select
          value={sortBy}
          onChange={(event) => onSortChange(event.target.value)}
          className="h-12 w-full appearance-none rounded-2xl border border-brand-line bg-white px-4 text-sm text-brand-ink outline-none"
        >
          {Object.entries(SORT_OPTIONS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      </div>
    </div>
  );
}

export default function App() {
  const initialCompany = loadCurrentCompany();
  const [screen, setScreen] = useState(() => {
    const initialStaff = initialCompany ? loadCurrentStaff(initialCompany) : "";
    if (!initialCompany) return SCREENS.companyLogin;
    return initialStaff ? SCREENS.home : SCREENS.staffLogin;
  });

  const [companies, setCompanies] = useState(() => loadCompanies());
  const [activeCompany, setActiveCompany] = useState(() => initialCompany);
  const [companyInput, setCompanyInput] = useState("");
  const [staffList, setStaffList] = useState(() =>
    initialCompany ? loadStaffList(initialCompany) : ["Oscar"],
  );
  const [activeStaff, setActiveStaff] = useState(() =>
    initialCompany ? loadCurrentStaff(initialCompany) : "",
  );
  const [staffInput, setStaffInput] = useState("");
  const [sections, setSections] = useState(() =>
    initialCompany ? loadSections(initialCompany) : ["Burger", "Vegetar", "Drikke"],
  );
  const [products, setProducts] = useState(() =>
    initialCompany ? loadProducts(initialCompany) : [],
  );
  const [orders, setOrders] = useState(() =>
    initialCompany ? trimFinishedOrders(loadOrders(initialCompany)) : [],
  );
  const [message, setMessage] = useState("");
  const [filter, setFilter] = useState("Alle");

  const [orderStartForm, setOrderStartForm] = useState(createEmptyOrderStartForm);
  const [orderForm, setOrderForm] = useState(createEmptyOrderForm);
  const [productForm, setProductForm] = useState(createEmptyProductForm);
  const [quickForm, setQuickForm] = useState(createEmptyQuickForm);
  const [productSearch, setProductSearch] = useState("");
  const [productSectionFilter, setProductSectionFilter] = useState("Alle");
  const [productSort, setProductSort] = useState("newest");

  useEffect(() => {
    saveCompanies(companies);
  }, [companies]);

  useEffect(() => {
    saveCurrentCompany(activeCompany);
  }, [activeCompany]);

  useEffect(() => {
    if (!activeCompany) return;
    saveStaffList(activeCompany, staffList);
  }, [activeCompany, staffList]);

  useEffect(() => {
    if (!activeCompany) return;
    saveCurrentStaff(activeCompany, activeStaff);
  }, [activeCompany, activeStaff]);

  useEffect(() => {
    if (!activeCompany) return;
    saveSections(activeCompany, sections);
  }, [activeCompany, sections]);

  useEffect(() => {
    if (!activeCompany) return;
    saveProducts(activeCompany, products);
  }, [activeCompany, products]);

  useEffect(() => {
    if (!activeCompany) return;
    saveOrders(activeCompany, trimFinishedOrders(orders));
  }, [activeCompany, orders]);

  useEffect(() => {
    if (!activeCompany) {
      setStaffList(["Oscar"]);
      setActiveStaff("");
      setSections(["Burger", "Vegetar", "Drikke"]);
      setProducts([]);
      setOrders([]);
      return;
    }
    setStaffList(loadStaffList(activeCompany));
    setActiveStaff(loadCurrentStaff(activeCompany));
    setSections(loadSections(activeCompany));
    setProducts(loadProducts(activeCompany));
    setOrders(trimFinishedOrders(loadOrders(activeCompany)));
    setQuickForm(createEmptyQuickForm());
    setProductForm(createEmptyProductForm());
  }, [activeCompany]);

  const visibleOrders = useMemo(() => {
    if (filter === "Alle") {
      return orders;
    }
    return orders.filter((order) => order.status === filter);
  }, [filter, orders]);

  const filteredProducts = useMemo(() => {
    let result = [...products];

    if (productSearch.trim()) {
      const query = productSearch.trim().toLowerCase();
      result = result.filter(
        (product) =>
          product.name.toLowerCase().includes(query) ||
          product.section.toLowerCase().includes(query),
      );
    }

    if (productSectionFilter !== "Alle") {
      result = result.filter((product) => product.section === productSectionFilter);
    }

    if (productSort === "name") {
      result.sort((a, b) => a.name.localeCompare(b.name, "nb"));
    } else if (productSort === "priceAsc") {
      result.sort((a, b) => a.price - b.price);
    } else if (productSort === "priceDesc") {
      result.sort((a, b) => b.price - a.price);
    } else {
      result.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    return result;
  }, [productSearch, productSectionFilter, productSort, products]);

  const selectedQuickItems = useMemo(
    () =>
      products
        .filter((product) => Number(quickForm.selections[product.id] || 0) > 0)
        .map((product) => ({
          ...product,
          quantity: Number(quickForm.selections[product.id]) || 0,
        })),
    [products, quickForm.selections],
  );

  const quickTotal = useMemo(
    () =>
      selectedQuickItems.reduce(
        (sum, product) => sum + product.quantity * product.price,
        0,
      ),
    [selectedQuickItems],
  );

  async function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function goToScreen(nextScreen) {
    setMessage("");
    setScreen(nextScreen);
  }

  function selectCompany(company) {
    setSections(loadSections(company));
    setProducts(loadProducts(company));
    setOrders(trimFinishedOrders(loadOrders(company)));
    setStaffList(loadStaffList(company));
    setActiveStaff(loadCurrentStaff(company));
    setQuickForm(createEmptyQuickForm());
    setOrderForm(createEmptyOrderForm());
    setProductForm(createEmptyProductForm());
    setOrderStartForm(createEmptyOrderStartForm());
    setActiveCompany(company);
    setScreen(SCREENS.staffLogin);
    setMessage(`Valgt ${company}`);
  }

  function handleCompanySubmit(event) {
    event.preventDefault();
    const trimmed = companyInput.trim();
    if (!trimmed) {
      setMessage("Skriv inn bedriftsnavn først.");
      return;
    }
    setCompanies((current) => (current.includes(trimmed) ? current : [...current, trimmed]));
    setCompanyInput("");
    selectCompany(trimmed);
  }

  function selectStaff(name) {
    const trimmed = name.trim();
    if (!trimmed) return;
    setActiveStaff(trimmed);
    setScreen(SCREENS.home);
    setMessage(`Innlogget som ${trimmed}`);
  }

  function handleStaffSubmit(event) {
    event.preventDefault();
    const trimmed = staffInput.trim();
    if (!trimmed) {
      setMessage("Skriv inn navn først.");
      return;
    }
    setStaffList((current) =>
      current.includes(trimmed) ? current : [trimmed, ...current].slice(0, 20),
    );
    setStaffInput("");
    selectStaff(trimmed);
  }

  function logoutStaff() {
    setActiveStaff("");
    setScreen(SCREENS.staffLogin);
    setMessage("");
  }

  function logoutCompany() {
    setSections(["Burger", "Vegetar", "Drikke"]);
    setProducts([]);
    setOrders([]);
    setStaffList(["Oscar"]);
    setActiveCompany("");
    setActiveStaff("");
    setOrderStartForm(createEmptyOrderStartForm());
    setScreen(SCREENS.companyLogin);
    setMessage("");
  }

  function updateOrderStartForm(field, value) {
    setOrderStartForm((current) => ({ ...current, [field]: value }));
  }

  function startOrderFlow(nextScreen) {
    setOrderForm((current) => ({
      ...current,
      customer: orderStartForm.customer,
    }));
    setQuickForm((current) => ({
      ...current,
      customer: orderStartForm.customer,
    }));
    goToScreen(nextScreen);
  }

  function updateOrderForm(field, value) {
    setOrderForm((current) => ({ ...current, [field]: value }));
  }

  function updateOrderLine(lineId, field, value) {
    setOrderForm((current) => ({
      ...current,
      items: current.items.map((item) =>
        item.id === lineId ? { ...item, [field]: value } : item,
      ),
    }));
  }

  function addOrderLine() {
    setOrderForm((current) => ({
      ...current,
      items: [...current.items, createEmptyOrderLine()],
    }));
  }

  function removeOrderLine(lineId) {
    setOrderForm((current) => ({
      ...current,
      items:
        current.items.length === 1
          ? current.items
          : current.items.filter((item) => item.id !== lineId),
    }));
  }

  function handleManualOrderSubmit(event) {
    event.preventDefault();
    const order = buildOrderFromManual(orderForm, activeStaff, activeCompany);
    if (!order.totalPrice || !order.items.length) {
      setMessage("Fyll inn pris og minst ett produkt.");
      return;
    }
    setOrders((current) => trimFinishedOrders([order, ...current]));
    setOrderForm(createEmptyOrderForm());
    setOrderStartForm(createEmptyOrderStartForm());
    setMessage(`Ordre lagret${order.customer ? `: ${order.customer}` : "."}`);
    setScreen(SCREENS.overview);
  }

  function updateProductForm(field, value) {
    setProductForm((current) => ({ ...current, [field]: value }));
  }

  async function handleProductImage(file) {
    if (!file) return;
    const image = await fileToDataUrl(file);
    setProductForm((current) => ({ ...current, image }));
  }

  function clearProductImage() {
    setProductForm((current) => ({ ...current, image: "" }));
  }

  function handleProductSubmit(event) {
    event.preventDefault();
    const product = buildProduct(productForm, sections[0]);

    if (!product.name || !product.price) {
      setMessage("Fyll inn produktnavn og pris.");
      return;
    }

    if (!sections.includes(product.section)) {
      setSections((current) => [...current, product.section]);
    }

    setProducts((current) => {
      const existing = current.find((item) => item.id === product.id);
      if (existing) {
        return current.map((item) => (item.id === product.id ? product : item));
      }
      return [product, ...current];
    });

    setProductForm(createEmptyProductForm());
    setMessage("Produkt lagret.");
  }

  function startEditProduct(product) {
    setProductForm({
      id: product.id,
      name: product.name,
      price: String(product.price),
      section: product.section,
      newSection: "",
      note: product.note || "",
      image: product.image || "",
    });
    setScreen(SCREENS.newProduct);
  }

  function deleteProduct(productId) {
    setProducts((current) => current.filter((product) => product.id !== productId));
    setQuickForm((current) => {
      const nextSelections = { ...current.selections };
      delete nextSelections[productId];
      return { ...current, selections: nextSelections };
    });
  }

  function updateQuickField(field, value) {
    setQuickForm((current) => ({ ...current, [field]: value }));
  }

  function setQuickQuantity(productId, quantity) {
    setQuickForm((current) => {
      const next = { ...current.selections };
      if (quantity <= 0) {
        delete next[productId];
      } else {
        next[productId] = quantity;
      }
      return { ...current, selections: next };
    });
  }

  function handleQuickOrderSubmit(event) {
    event.preventDefault();
    const order = buildOrderFromProducts(quickForm, products, activeStaff, activeCompany);
    if (!order.items.length) {
      setMessage("Velg minst ett produkt.");
      return;
    }
    setOrders((current) => trimFinishedOrders([order, ...current]));
    setQuickForm(createEmptyQuickForm());
    setOrderStartForm(createEmptyOrderStartForm());
    setMessage(`Ordre lagret${order.customer ? `: ${order.customer}` : "."}`);
    setScreen(SCREENS.overview);
  }

  function updateOrderStatus(orderId, status) {
    setOrders((current) =>
      trimFinishedOrders(
        current.map((order) => (order.id === orderId ? { ...order, status } : order)),
      ),
    );
  }

  function deleteOrder(orderId) {
    setOrders((current) => current.filter((order) => order.id !== orderId));
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-4xl flex-col px-4 py-4 sm:px-6 sm:py-6">
      <div className="flex flex-1 flex-col gap-6">
        {message ? (
          <div className="rounded-2xl border border-brand-info/20 bg-brand-info/10 px-4 py-3 text-sm font-semibold text-brand-info">
            {message}
          </div>
        ) : null}

        {screen === SCREENS.companyLogin ? (
          <section className="flex flex-1 items-center justify-center py-4 md:py-8">
            <div className="w-full max-w-xl">
              <Card className="border border-white/80 bg-white/90 shadow-[0_24px_80px_rgba(15,23,42,0.08)]">
                <CardContent className="space-y-6 p-5 sm:p-6 md:p-8">
                  <div className="space-y-3 text-center">
                    <Logo className="justify-center" />
                    <p className="text-sm font-medium text-slate-500">Superspeedfood kantine</p>
                    <p className="text-sm font-medium text-slate-500">Velg eller opprett bedrift</p>
                  </div>

                  <form className="space-y-3" onSubmit={handleCompanySubmit}>
                    <Input
                      value={companyInput}
                      onChange={(event) => setCompanyInput(event.target.value)}
                      placeholder="Opprett ny bedrift"
                      className="h-14 text-base"
                    />
                    <Button type="submit" className="h-14 w-full rounded-2xl text-base">
                      Opprett ny bedrift
                    </Button>
                  </form>

                  <div className="grid gap-3">
                    {companies.map((company) => (
                      <Button
                        key={company}
                        variant="outline"
                        className="h-14 justify-start rounded-2xl px-4 text-base"
                        onClick={() => selectCompany(company)}
                      >
                        {company}
                      </Button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </section>
        ) : null}

        {screen === SCREENS.staffLogin ? (
          <section className="flex flex-1 items-center justify-center py-4 md:py-8">
            <div className="w-full max-w-xl">
              <Card className="border border-white/80 bg-white/90 shadow-[0_24px_80px_rgba(15,23,42,0.08)]">
                <CardContent className="space-y-6 p-5 sm:p-6 md:p-8">
                  <div className="space-y-3 text-center">
                    <Logo className="justify-center" />
                    <p className="text-sm font-medium text-slate-500">Superspeedfood kantine</p>
                    <p className="text-sm font-medium text-brand-navy">{activeCompany}</p>
                    <p className="text-sm font-medium text-slate-500">Velg eller skriv inn navn</p>
                  </div>

                  <form className="space-y-3" onSubmit={handleStaffSubmit}>
                    <Input
                      value={staffInput}
                      onChange={(event) => setStaffInput(event.target.value)}
                      placeholder="Skriv ditt navn"
                      className="h-14 text-base"
                    />
                    <Button type="submit" className="h-14 w-full rounded-2xl text-base">
                      Fortsett
                    </Button>
                  </form>

                  <div className="grid gap-2">
                    {staffList.map((staff) => (
                      <Button
                        key={staff}
                        variant="outline"
                        className="h-12 justify-start rounded-2xl px-4"
                        onClick={() => selectStaff(staff)}
                      >
                        <UserRound className="mr-2 h-4 w-4" />
                        {staff}
                      </Button>
                    ))}
                  </div>

                  <Button
                    variant="ghost"
                    className="h-11 w-full rounded-2xl"
                    onClick={logoutCompany}
                  >
                    Bytt bedrift
                  </Button>
                </CardContent>
              </Card>
            </div>
          </section>
        ) : null}

        {screen === SCREENS.home ? (
          <section className="flex flex-1 items-center justify-center py-4 md:py-8">
            <div className="w-full max-w-[46rem]">
              <Card className="border border-white/80 bg-white/90 shadow-[0_24px_80px_rgba(15,23,42,0.08)]">
                <CardContent className="space-y-6 p-5 sm:p-6 md:p-8">
                  <div className="space-y-3 text-center">
                    <Logo className="justify-center" />
                    <div className="text-sm font-medium text-slate-500">Superspeedfood kantine</div>
                    <div className="text-sm font-medium text-brand-navy">{activeCompany}</div>
                    <div className="text-sm font-medium text-slate-500">
                      Innlogget som <span className="font-bold text-brand-navy">{activeStaff}</span>
                    </div>
                  </div>

                  <div className="grid gap-4">
                    <HomeButton
                      title="Lag ny ordre"
                      subtitle="Start bestillingen og velg flyt"
                      icon={ClipboardList}
                      tone="navy"
                      onClick={() => goToScreen(SCREENS.orderStart)}
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <Button variant="ghost" className="h-12 rounded-2xl px-4" onClick={logoutCompany}>
                      Bytt bedrift
                    </Button>
                    <Button variant="outline" className="h-12 rounded-2xl px-4" onClick={logoutStaff}>
                      <LogOut className="mr-2 h-4 w-4" />
                      Bytt bruker
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </section>
        ) : null}

        {screen === SCREENS.orderStart ? (
          <section className="space-y-5">
            <TopBar title="Lag ny ordre" onBack={() => goToScreen(SCREENS.home)} />
            <Card>
              <CardContent className="space-y-5 p-5 sm:p-6">
                <Input
                  value={orderStartForm.customer}
                  onChange={(event) => updateOrderStartForm("customer", event.target.value)}
                  placeholder="Navn på personen som bestiller (valgfritt)"
                  className="h-14 text-base"
                />
                <div className="grid gap-4">
                  <HomeButton
                    title="Nytt produkt"
                    subtitle="Lag en manuell ordre med egne produktlinjer"
                    icon={Plus}
                    tone="light"
                    onClick={() => startOrderFlow(SCREENS.newOrder)}
                  />
                  <HomeButton
                    title="Quick Add"
                    subtitle="Velg fra lagrede produkter"
                    icon={Zap}
                    tone="orange"
                    onClick={() => startOrderFlow(SCREENS.quickAdd)}
                  />
                </div>
              </CardContent>
            </Card>
          </section>
        ) : null}

        {screen === SCREENS.newOrder ? (
          <section className="space-y-5">
            <TopBar
              title="Ny ordre"
              onBack={() => goToScreen(SCREENS.orderStart)}
              rightAction={
                <Button variant="outline" className="h-12 rounded-2xl px-4" onClick={logoutStaff}>
                  <LogOut className="mr-2 h-4 w-4" />
                  Bytt bruker
                </Button>
              }
            />
            <Card>
              <CardContent className="space-y-5 p-5 sm:p-6">
                <form className="space-y-5" onSubmit={handleManualOrderSubmit}>
                  <Input
                    value={orderForm.customer}
                    onChange={(event) => updateOrderForm("customer", event.target.value)}
                    placeholder="Navn på personen som bestiller (valgfritt)"
                    className="h-14 text-base"
                  />
                  <Input
                    value={orderForm.price}
                    onChange={(event) => updateOrderForm("price", event.target.value)}
                    placeholder="Total pris"
                    inputMode="decimal"
                    className="h-14 text-base"
                  />
                  <Textarea
                    value={orderForm.note}
                    onChange={(event) => updateOrderForm("note", event.target.value)}
                    placeholder="Kommentar"
                    className="min-h-24 text-base"
                  />

                  <div className="space-y-3">
                    {orderForm.items.map((item) => (
                      <ManualOrderRow
                        key={item.id}
                        item={item}
                        onChange={updateOrderLine}
                        onRemove={removeOrderLine}
                        removable={orderForm.items.length > 1}
                      />
                    ))}
                  </div>

                  <Button variant="outline" className="h-12 w-full rounded-2xl" onClick={addOrderLine}>
                    <Plus className="mr-2 h-4 w-4" />
                    Legg til produktlinje
                  </Button>

                  <Button type="submit" size="lg" className="h-16 w-full rounded-[24px] text-lg">
                    <ClipboardList className="mr-3 h-5 w-5" />
                    Lagre ordre
                  </Button>
                </form>
              </CardContent>
            </Card>
          </section>
        ) : null}

        {screen === SCREENS.newProduct ? (
          <section className="space-y-5">
            <TopBar title="Produkter" onBack={() => goToScreen(SCREENS.orderStart)} />
            <Card>
              <CardContent className="space-y-5 p-5 sm:p-6">
                <form className="space-y-5" onSubmit={handleProductSubmit}>
                  <Input
                    value={productForm.name}
                    onChange={(event) => updateProductForm("name", event.target.value)}
                    placeholder="Produktnavn"
                    className="h-14 text-base"
                  />
                  <Input
                    value={productForm.price}
                    onChange={(event) => updateProductForm("price", event.target.value)}
                    placeholder="Pris per produkt"
                    inputMode="decimal"
                    className="h-14 text-base"
                  />

                  <div className="grid gap-3 md:grid-cols-[1fr_1fr]">
                    <div className="relative">
                      <select
                        value={productForm.section}
                        onChange={(event) => updateProductForm("section", event.target.value)}
                        className="h-14 w-full appearance-none rounded-2xl border border-brand-line bg-white px-4 text-sm text-brand-ink outline-none"
                      >
                        <option value="">Velg seksjon</option>
                        {sections.map((section) => (
                          <option key={section} value={section}>
                            {section}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    </div>
                    <Input
                      value={productForm.newSection}
                      onChange={(event) => updateProductForm("newSection", event.target.value)}
                      placeholder="Eller opprett ny seksjon"
                      className="h-14 text-base"
                    />
                  </div>

                  <Textarea
                    value={productForm.note}
                    onChange={(event) => updateProductForm("note", event.target.value)}
                    placeholder="Kort beskrivelse"
                    className="min-h-24 text-base"
                  />

                  <ProductImagePicker image={productForm.image} onFileChange={handleProductImage} />
                  {productForm.image ? (
                    <Button variant="ghost" className="h-10 rounded-xl px-3 text-sm" onClick={clearProductImage}>
                      <X className="mr-2 h-4 w-4" />
                      Fjern bilde
                    </Button>
                  ) : null}

                  <div className="flex gap-2">
                    <Button type="submit" className="h-14 flex-1 rounded-2xl text-base">
                      {productForm.id ? "Oppdater produkt" : "Lagre produkt"}
                    </Button>
                    {productForm.id ? (
                      <Button
                        type="button"
                        variant="outline"
                        className="h-14 rounded-2xl px-4"
                        onClick={() => setProductForm(createEmptyProductForm())}
                      >
                        Avbryt
                      </Button>
                    ) : null}
                  </div>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="space-y-4 p-5 sm:p-6">
                <div className="text-lg font-bold text-brand-navy">Eksisterende produkter</div>
                {products.length ? (
                  <div className="grid gap-3">
                    {products.map((product) => (
                      <div
                        key={product.id}
                        className="rounded-[24px] border border-brand-line bg-white p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-3">
                            {product.image ? (
                              <img
                                src={product.image}
                                alt={product.name}
                                className="h-14 w-14 rounded-2xl object-cover"
                              />
                            ) : null}
                            <div className="min-w-0">
                              <div className="truncate text-lg font-bold text-brand-navy">
                                {product.name}
                              </div>
                              <div className="text-sm text-slate-500">
                                {product.section} · {formatCurrency(product.price)}
                              </div>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              className="h-10 rounded-xl px-3"
                              onClick={() => startEditProduct(product)}
                            >
                              <Pencil className="mr-2 h-4 w-4" />
                              Rediger
                            </Button>
                            <Button
                              variant="ghost"
                              className="h-10 rounded-xl border border-brand-line px-3"
                              onClick={() => deleteProduct(product.id)}
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Slett
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-2xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
                    Ingen produkter enda for {activeCompany}.
                  </div>
                )}
              </CardContent>
            </Card>
          </section>
        ) : null}

        {screen === SCREENS.quickAdd ? (
          <section className="space-y-5">
            <TopBar title="Quick Add" onBack={() => goToScreen(SCREENS.orderStart)} />

            <Card>
              <CardContent className="space-y-5 p-5 sm:p-6">
                <Input
                  value={quickForm.customer}
                  onChange={(event) => updateQuickField("customer", event.target.value)}
                  placeholder="Navn på personen som bestiller (valgfritt)"
                  className="h-14 text-base"
                />
                <Textarea
                  value={quickForm.note}
                  onChange={(event) => updateQuickField("note", event.target.value)}
                  placeholder="Kommentar"
                  className="min-h-24 text-base"
                />
                <ProductFilters
                  search={productSearch}
                  onSearchChange={setProductSearch}
                  sectionFilter={productSectionFilter}
                  onSectionChange={setProductSectionFilter}
                  sortBy={productSort}
                  onSortChange={setProductSort}
                  sections={sections}
                />
              </CardContent>
            </Card>

            <div className="grid gap-3">
              {filteredProducts.length ? (
                filteredProducts.map((product) => {
                  const quantity = Number(quickForm.selections[product.id] || 0);
                  return (
                    <Card key={product.id}>
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex min-w-0 items-center gap-3">
                            {product.image ? (
                              <img
                                src={product.image}
                                alt={product.name}
                                className="h-16 w-16 rounded-2xl object-cover"
                              />
                            ) : null}
                            <div className="min-w-0">
                              <div className="truncate text-lg font-bold text-brand-navy">
                                {product.name}
                              </div>
                              <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-500">
                                <span>{product.section}</span>
                                <span>·</span>
                                <span>{formatCurrency(product.price)}</span>
                              </div>
                              {product.note ? (
                                <div className="mt-1 text-sm text-slate-500">{product.note}</div>
                              ) : null}
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              className="h-11 w-11 rounded-2xl p-0"
                              onClick={() => setQuickQuantity(product.id, quantity - 1)}
                              disabled={quantity <= 0}
                            >
                              -
                            </Button>
                            <div className="flex h-11 min-w-12 items-center justify-center rounded-2xl bg-slate-50 px-3 text-sm font-bold text-brand-navy">
                              {quantity}
                            </div>
                            <Button
                              variant="outline"
                              className="h-11 w-11 rounded-2xl p-0"
                              onClick={() => setQuickQuantity(product.id, quantity + 1)}
                            >
                              +
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })
              ) : (
                <Card>
                  <CardContent className="p-8 text-center text-slate-500">
                    Ingen produkter matcher søket.
                  </CardContent>
                </Card>
              )}
            </div>

            <Card>
              <CardContent className="space-y-4 p-5 sm:p-6">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="text-lg font-bold text-brand-navy">Valgte produkter</div>
                    <div className="text-sm text-slate-500">
                      {selectedQuickItems.length} produkter valgt
                    </div>
                  </div>
                  <div className="text-lg font-extrabold text-brand-orange">
                    {formatCurrency(quickTotal)}
                  </div>
                </div>

                {selectedQuickItems.length ? (
                  <div className="flex flex-wrap gap-2">
                    {selectedQuickItems.map((product) => (
                      <ProductChip key={product.id} item={product} />
                    ))}
                  </div>
                ) : (
                  <div className="rounded-2xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
                    Velg produkter over for å bygge bestillingen.
                  </div>
                )}
              </CardContent>
            </Card>
          </section>
        ) : null}

        {screen === SCREENS.help ? (
          <section className="space-y-5">
            <TopBar
              title="Hjelp"
              onBack={() =>
                goToScreen(activeStaff ? SCREENS.home : activeCompany ? SCREENS.staffLogin : SCREENS.companyLogin)
              }
            />
            <Card>
              <CardContent className="space-y-5 p-5 sm:p-6">
                <div className="rounded-2xl bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-600">
                  Superspeedfood kantine: enkel guide for {activeCompany || "valgt bedrift"}.
                </div>

                <div className="space-y-4">
                  <div className="rounded-2xl border border-brand-line bg-white p-4">
                    <div className="text-base font-bold text-brand-navy">1. Velg bedrift og ansatt</div>
                    <p className="mt-1 text-sm leading-6 text-slate-600">
                      Velg riktig bedrift først. Deretter velger du eller skriver inn navnet ditt.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-brand-line bg-white p-4">
                    <div className="text-base font-bold text-brand-navy">2. Nytt produkt</div>
                    <p className="mt-1 text-sm leading-6 text-slate-600">
                      Lag produkter med navn, pris, bilde og seksjon. Seksjoner kan være for eksempel Burger, Vegetar eller Drikke.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-brand-line bg-white p-4">
                    <div className="text-base font-bold text-brand-navy">3. Quick Add</div>
                    <p className="mt-1 text-sm leading-6 text-slate-600">
                      Etter at du har startet en ny ordre kan du bruke Quick Add til å søke, sortere og velge produkter.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-brand-line bg-white p-4">
                    <div className="text-base font-bold text-brand-navy">4. Lag ny ordre</div>
                    <p className="mt-1 text-sm leading-6 text-slate-600">
                      Start alltid med `Lag ny ordre`. Der kan du legge inn kundenavn hvis du har det, og så velge `Nytt produkt` eller `Quick Add`.
                    </p>
                    <p className="mt-1 text-sm leading-6 text-slate-600">
                      Hvis kundenavn mangler, lager systemet automatisk en bestillingskode som vises i oversikten.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-brand-line bg-white p-4">
                    <div className="text-base font-bold text-brand-navy">5. Oversikt</div>
                    <p className="mt-1 text-sm leading-6 text-slate-600">
                      Her ser du alle bestillinger for valgt bedrift. Endre status eller slett ved behov.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-orange-200 bg-orange-50 p-4">
                    <div className="text-base font-bold text-brand-orange">Viktig</div>
                    <p className="mt-1 text-sm leading-6 text-slate-700">
                      Produkter, ansatte og ordrer er egne for hver bedrift. Velg alltid riktig bedrift før du jobber.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </section>
        ) : null}

        {screen === SCREENS.overview ? (
          <section className="space-y-5">
            <TopBar
              title="Oversikt"
              onBack={() => goToScreen(SCREENS.home)}
              rightAction={
                <Button variant="outline" className="h-12 rounded-2xl px-4" onClick={logoutStaff}>
                  <LogOut className="mr-2 h-4 w-4" />
                  Bytt bruker
                </Button>
              }
            />
            <div className="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
              Maks 20 ferdige bestillinger beholdes.
            </div>
            <div className="flex flex-wrap gap-2">
              {["Alle", ...ORDER_STATUSES].map((status) => (
                <Button
                  key={status}
                  variant={filter === status ? "default" : "outline"}
                  className="h-11 rounded-full px-5"
                  onClick={() => setFilter(status)}
                >
                  {status}
                </Button>
              ))}
            </div>

            <div className="grid gap-3">
              {visibleOrders.length ? (
                visibleOrders.map((order) => (
                  <Card key={order.id}>
                    <CardContent className="space-y-4 p-5">
                      <div className="flex flex-wrap items-center gap-3">
                        <h2 className="text-xl font-extrabold text-brand-navy">{getOrderLabel(order)}</h2>
                        <Badge status={order.status}>{order.status}</Badge>
                        <span className="text-sm text-slate-400">{formatTime(order.createdAt)}</span>
                      </div>
                      <div className="grid gap-2 text-sm text-slate-600 md:grid-cols-3">
                        <div>
                          <span className="font-semibold text-brand-navy">Pris:</span>{" "}
                          {formatCurrency(order.totalPrice)}
                        </div>
                        <div>
                          <span className="font-semibold text-brand-navy">Kode:</span>{" "}
                          {order.orderCode}
                        </div>
                        <div>
                          <span className="font-semibold text-brand-navy">Tatt av:</span>{" "}
                          {order.takenBy || "-"}
                        </div>
                        <div className="md:col-span-3">
                          <span className="font-semibold text-brand-navy">Kilde:</span>{" "}
                          {order.source === "quick-add" ? "Quick Add" : "Ny ordre"}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {order.items.map((item) => (
                          <ProductChip key={item.id} item={item} compact />
                        ))}
                      </div>
                      <div className="grid gap-3 md:grid-cols-[1fr_auto]">
                        <select
                          value={order.status}
                          onChange={(event) => updateOrderStatus(order.id, event.target.value)}
                          className="h-12 rounded-2xl border border-brand-line bg-white px-4 text-base text-brand-ink outline-none"
                        >
                          {ORDER_STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>
                        <Button
                          variant="destructive"
                          className="h-12 rounded-2xl"
                          onClick={() => deleteOrder(order.id)}
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Slett
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <Card>
                  <CardContent className="p-8 text-center text-slate-500">
                    Ingen ordrer for {activeCompany}.
                  </CardContent>
                </Card>
              )}
            </div>
          </section>
        ) : null}
      </div>

      {screen === SCREENS.quickAdd ? (
        <BottomAction
          label={`Fullfør bestilling ${selectedQuickItems.length ? `(${selectedQuickItems.length})` : ""}`}
          icon={ClipboardList}
          onClick={(event) => handleQuickOrderSubmit(event)}
          variant="default"
        />
      ) : null}

      {screen !== SCREENS.companyLogin &&
      screen !== SCREENS.staffLogin &&
      screen !== SCREENS.overview &&
      screen !== SCREENS.quickAdd ? (
        <BottomAction
          label="Oversikt"
          icon={Eye}
          variant={screen === SCREENS.home ? "default" : "outline"}
          onClick={() => goToScreen(SCREENS.overview)}
        />
      ) : null}

      {screen === SCREENS.overview ? (
        <BottomAction
          label="Hjem"
          icon={House}
          variant="outline"
          onClick={() => goToScreen(SCREENS.home)}
        />
      ) : null}

      <HelpButton onClick={() => goToScreen(SCREENS.help)} active={screen === SCREENS.help} />
    </div>
  );
}
