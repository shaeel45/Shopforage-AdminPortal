import React, { useState, useEffect } from "react";
import Modal from "../components/Modal";
import Badge from "../components/Badge";
import { useToast } from "../context/ToastContext";
import { deleteCustomer, fetchCustomers } from "../api";

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatMoney(value) {
  return `$${(Number(value) || 0).toFixed(2)}`;
}

export default function Customers() {
  const { addToast } = useToast();
  const [search, setSearch] = useState("");
  const [viewCustomer, setViewCustomer] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    // `loading` already starts as true, so no synchronous setState is needed here.
    fetchCustomers()
      .then((data) => {
        if (!cancelled) {
          const normalized = (Array.isArray(data) ? data : []).map((u) => ({
            id: u.id ?? u.userId,
            name: [u.fullname, u.lastname].filter(Boolean).join(" ") || u.email,
            email: u.email,
            avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${u.email}`,
            joinedDate: u.createdAt
              ? new Date(u.createdAt).toLocaleDateString("en-US", { month: "short", year: "numeric" })
              : "—",
            orderCount: Number(u.orderCount) || 0,
            totalSpent: Number(u.totalSpent) || 0,
            role: u.role || "CUSTOMER",
            orders: Array.isArray(u.orders) ? u.orders : [],
          }));
          setCustomers(normalized);
        }
      })
      .catch((err) => console.error("Failed to load customers:", err))
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const filtered = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.email.toLowerCase().includes(search.toLowerCase())
  );

  // Order history now comes from the API with the customer record.
  const customerOrders = viewCustomer?.orders || [];

  const handleDelete = async () => {
    if (!deleteTarget) return;

    setDeleting(true);
    try {
      await deleteCustomer(deleteTarget.id);
      setCustomers((prev) =>
        prev.filter((c) => String(c.id) !== String(deleteTarget.id))
      );
      if (viewCustomer && String(viewCustomer.id) === String(deleteTarget.id)) {
        setViewCustomer(null);
      }
      addToast(`${deleteTarget.name} has been deleted.`, "success");
      setDeleteTarget(null);
    } catch (error) {
      addToast(error.message || "Could not delete the customer.", "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search customers by name or email…"
          className="px-4 py-2 text-sm border border-stone-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-stone-900 w-80"
        />
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between">
          <h3 className="font-extrabold text-stone-900 tracking-tight">Customers</h3>
          <span className="text-xs text-stone-500 font-medium">
            {loading ? "Loading…" : `${filtered.length} customers`}
          </span>
        </div>

        {loading ? (
          <div className="px-6 py-12 text-center">
            <div className="inline-block w-6 h-6 border-2 border-stone-300 border-t-stone-900 rounded-full animate-spin" />
            <p className="text-sm text-stone-400 mt-3">Loading customers…</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-stone-50 border-b border-stone-100 text-left">
                  <th className="px-6 py-3 text-xs font-bold uppercase tracking-wider text-stone-500">Customer</th>
                  <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-stone-500">Email</th>
                  <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-stone-500">Role</th>
                  <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-stone-500">Joined</th>
                  <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-stone-500">Orders</th>
                  <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-stone-500">Total Spent</th>
                  <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-stone-500">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c, i) => (
                  <tr key={c.id} className={`border-b border-stone-50 hover:bg-stone-50 transition-colors ${i % 2 !== 0 ? "bg-stone-50/40" : ""}`}>
                    <td className="px-6 py-3">
                      <div className="flex items-center gap-3">
                        <img src={c.avatar} alt={c.name} className="w-8 h-8 rounded-full bg-stone-100 flex-shrink-0" />
                        <span className="font-semibold text-stone-900">{c.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-stone-500">{c.email}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-block text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                        c.role === "ADMIN"
                          ? "bg-violet-100 text-violet-700"
                          : "bg-stone-100 text-stone-600"
                      }`}>
                        {c.role}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-stone-500 text-xs">{c.joinedDate}</td>
                    <td className="px-4 py-3 text-stone-700 font-semibold">{c.orderCount}</td>
                    <td className="px-4 py-3 font-bold text-stone-900">{formatMoney(c.totalSpent)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setViewCustomer(c)}
                          className="text-xs font-semibold text-stone-600 hover:text-stone-900 border border-stone-200 px-2.5 py-1 rounded-lg hover:bg-stone-50 transition-colors"
                        >
                          View Orders
                        </button>
                        <button
                          onClick={() => setDeleteTarget(c)}
                          disabled={c.role === "ADMIN"}
                          title={c.role === "ADMIN" ? "Admin accounts cannot be deleted" : "Delete customer"}
                          className="text-xs font-semibold text-red-600 border border-red-100 px-2.5 py-1 rounded-lg hover:bg-red-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr><td colSpan={7} className="px-6 py-12 text-center text-stone-400 text-sm">No customers found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Customer Order History Modal */}
      <Modal open={!!viewCustomer} onClose={() => setViewCustomer(null)} title={`${viewCustomer?.name}'s Orders`} size="lg">
        {viewCustomer && (
          <div className="space-y-5">
            {/* Customer Summary */}
            <div className="flex items-center gap-4 p-4 bg-stone-50 rounded-xl border border-stone-100">
              <img src={viewCustomer.avatar} alt={viewCustomer.name} className="w-14 h-14 rounded-full bg-stone-200" />
              <div>
                <p className="font-extrabold text-stone-900">{viewCustomer.name}</p>
                <p className="text-sm text-stone-500">{viewCustomer.email}</p>
                <div className="flex gap-4 mt-1 text-xs text-stone-500">
                  <span>Joined: <strong className="text-stone-700">{viewCustomer.joinedDate}</strong></span>
                  <span>Orders: <strong className="text-stone-700">{viewCustomer.orderCount}</strong></span>
                  <span>Total Spent: <strong className="text-stone-900">{formatMoney(viewCustomer.totalSpent)}</strong></span>
                </div>
              </div>
            </div>

            {/* Orders Table */}
            {customerOrders.length > 0 ? (
              <div className="border border-stone-100 rounded-xl overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-stone-50 border-b border-stone-100">
                      <th className="text-left px-4 py-2.5 text-xs font-bold text-stone-500 uppercase">Order ID</th>
                      <th className="text-left px-4 py-2.5 text-xs font-bold text-stone-500 uppercase">Date</th>
                      <th className="text-left px-4 py-2.5 text-xs font-bold text-stone-500 uppercase">Total</th>
                      <th className="text-left px-4 py-2.5 text-xs font-bold text-stone-500 uppercase">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {customerOrders.map((o, i) => (
                      <tr key={o.id} className={`border-b border-stone-50 last:border-0 ${i % 2 !== 0 ? "bg-stone-50/40" : ""}`}>
                        <td className="px-4 py-2.5 font-semibold text-stone-900 font-mono">
                          {o.orderNumber || `#${o.id}`}
                        </td>
                        <td className="px-4 py-2.5 text-stone-500">{formatDate(o.createdAt)}</td>
                        <td className="px-4 py-2.5 font-bold text-stone-900">{formatMoney(o.total)}</td>
                        <td className="px-4 py-2.5">
                          <Badge type={String(o.status || "").toLowerCase()} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-sm text-stone-400 text-center py-8">No orders found for this customer.</p>
            )}
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={!!deleteTarget}
        onClose={() => (deleting ? null : setDeleteTarget(null))}
        title="Delete customer"
        size="sm"
      >
        {deleteTarget && (
          <div className="space-y-5">
            <p className="text-sm text-stone-600">
              Delete <strong className="text-stone-900">{deleteTarget.name}</strong>{" "}
              ({deleteTarget.email})? This removes the account and cannot be
              undone. Their past orders are kept for reporting.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="text-sm font-semibold text-stone-600 border border-stone-200 px-4 py-2 rounded-xl hover:bg-stone-50 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="text-sm font-bold bg-red-600 text-white px-4 py-2 rounded-xl hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {deleting ? "Deleting…" : "Delete customer"}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
