import React, { useEffect, useState } from "react";
import { useToast } from "../context/ToastContext";
import { defaultSettings } from "../data/adminData";
import { fetchStoreSettings, updateStoreSettings } from "../api";

function Field({ label, hint, children }) {
  return (
    <div>
      <label className="block text-xs font-bold text-stone-600 uppercase tracking-wider mb-1.5">{label}</label>
      {children}
      {hint && <p className="text-xs text-stone-400 mt-1">{hint}</p>}
    </div>
  );
}

/** Keep only the keys the API understands, coercing numbers/booleans. */
function toSettingsPayload(source) {
  return {
    storeName: String(source.storeName ?? "").trim(),
    tagline: String(source.tagline ?? "").trim(),
    supportEmail: String(source.supportEmail ?? "").trim(),
    bannerText: String(source.bannerText ?? ""),
    bannerActive: Boolean(source.bannerActive),
    freeShippingEnabled: Boolean(source.freeShippingEnabled),
    freeShippingThreshold: Math.max(0, Number(source.freeShippingThreshold) || 0),
    standardShippingRate: Math.max(0, Number(source.standardShippingRate) || 0),
    expressShippingRate: Math.max(0, Number(source.expressShippingRate) || 0),
    handlingDays: Math.max(0, Math.trunc(Number(source.handlingDays) || 0)),
    currency: source.currency || "USD",
  };
}

function mergeSettings(raw) {
  return toSettingsPayload({ ...defaultSettings, ...(raw || {}) });
}

export default function Settings() {
  const { addToast } = useToast();
  const [settings, setSettings] = useState(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    let cancelled = false;

    fetchStoreSettings()
      .then((raw) => {
        if (!cancelled) setSettings(mergeSettings(raw));
      })
      .catch((error) => {
        if (!cancelled) {
          addToast(`Could not load settings: ${error.message}`, "error");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [addToast]);

  const update = (key, value) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
  };

  const updateNumber = (key, rawValue) => {
    update(key, rawValue === "" ? 0 : Number(rawValue));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const saved = await updateStoreSettings(toSettingsPayload(settings));
      setSettings(mergeSettings(saved));
      setDirty(false);
      addToast("Store settings saved successfully!", "success");
    } catch (error) {
      addToast(error.message || "Could not save settings.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setSettings(defaultSettings);
    setDirty(true);
    addToast("Reset to defaults — press Save to persist.", "info");
  };

  if (loading) {
    return (
      <div className="max-w-3xl bg-white rounded-2xl border border-stone-200 px-6 py-16 text-center">
        <div className="inline-block w-6 h-6 border-2 border-stone-300 border-t-stone-900 rounded-full animate-spin" />
        <p className="text-sm text-stone-400 mt-3">Loading settings…</p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-8">
      <form onSubmit={handleSave} className="space-y-6">
        {/* Store Identity */}
        <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-stone-100 bg-stone-50">
            <h3 className="font-extrabold text-stone-900 tracking-tight">🏪 Store Identity</h3>
            <p className="text-xs text-stone-500 mt-0.5">Basic branding information for your store.</p>
          </div>
          <div className="p-6 space-y-5">
            <Field label="Store Name">
              <input
                type="text"
                value={settings.storeName}
                onChange={(e) => update("storeName", e.target.value)}
                className="w-full px-3 py-2.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-stone-900 bg-stone-50"
              />
            </Field>
            <Field label="Store Tagline">
              <input
                type="text"
                value={settings.tagline}
                onChange={(e) => update("tagline", e.target.value)}
                className="w-full px-3 py-2.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-stone-900 bg-stone-50"
              />
            </Field>
            <Field label="Support Email">
              <input
                type="email"
                value={settings.supportEmail}
                onChange={(e) => update("supportEmail", e.target.value)}
                className="w-full px-3 py-2.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-stone-900 bg-stone-50"
              />
            </Field>
          </div>
        </div>

        {/* Promotions & Shipping */}
        <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-stone-100 bg-stone-50">
            <h3 className="font-extrabold text-stone-900 tracking-tight">🚚 Promotions & Shipping</h3>
            <p className="text-xs text-stone-500 mt-0.5">
              Configure the promotional banner and the shipping rules the storefront uses at checkout.
            </p>
          </div>
          <div className="p-6 space-y-5">
            <Field
              label="Top Banner Text"
              hint="Displayed in the storefront header. Leave empty to show the free-shipping hint instead."
            >
              <textarea
                value={settings.bannerText}
                onChange={(e) => update("bannerText", e.target.value)}
                rows={2}
                className="w-full px-3 py-2.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-stone-900 bg-stone-50 resize-none"
              />
            </Field>

            <label className="flex items-center justify-between gap-4 p-3 rounded-xl border border-stone-200 bg-stone-50">
              <span className="text-sm font-semibold text-stone-700">Show the promotions banner</span>
              <input
                type="checkbox"
                checked={Boolean(settings.bannerActive)}
                onChange={(e) => update("bannerActive", e.target.checked)}
                className="h-4 w-4 accent-stone-900"
              />
            </label>

            <label className="flex items-center justify-between gap-4 p-3 rounded-xl border border-stone-200 bg-stone-50">
              <span className="text-sm font-semibold text-stone-700">Offer free standard shipping</span>
              <input
                type="checkbox"
                checked={Boolean(settings.freeShippingEnabled)}
                onChange={(e) => update("freeShippingEnabled", e.target.checked)}
                className="h-4 w-4 accent-stone-900"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Free Shipping Threshold ($)" hint="Orders at or above this subtotal ship free.">
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 font-medium text-sm">$</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={settings.freeShippingThreshold}
                    onChange={(e) => updateNumber("freeShippingThreshold", e.target.value)}
                    disabled={!settings.freeShippingEnabled}
                    className="w-full pl-7 pr-3 py-2.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-stone-900 bg-stone-50 disabled:opacity-50"
                  />
                </div>
              </Field>

              <Field label="Currency">
                <select
                  value={settings.currency}
                  onChange={(e) => update("currency", e.target.value)}
                  className="w-full px-3 py-2.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-stone-900 bg-stone-50"
                >
                  {["USD", "EUR", "GBP", "CAD", "AUD"].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </Field>

              <Field label="Standard Shipping Rate ($)">
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 font-medium text-sm">$</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={settings.standardShippingRate}
                    onChange={(e) => updateNumber("standardShippingRate", e.target.value)}
                    className="w-full pl-7 pr-3 py-2.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-stone-900 bg-stone-50"
                  />
                </div>
              </Field>

              <Field label="Express Shipping Rate ($)">
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 font-medium text-sm">$</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={settings.expressShippingRate}
                    onChange={(e) => updateNumber("expressShippingRate", e.target.value)}
                    className="w-full pl-7 pr-3 py-2.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-stone-900 bg-stone-50"
                  />
                </div>
              </Field>

              <Field label="Handling Days" hint="Added to the delivery estimate shown at checkout.">
                <input
                  type="number"
                  min="0"
                  max="30"
                  step="1"
                  value={settings.handlingDays}
                  onChange={(e) => updateNumber("handlingDays", e.target.value)}
                  className="w-full px-3 py-2.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-stone-900 bg-stone-50"
                />
              </Field>
            </div>
          </div>
        </div>

        {/* Preview */}
        <div className="bg-stone-900 rounded-2xl overflow-hidden">
          <div className="px-6 py-3 border-b border-stone-700 flex items-center justify-between">
            <p className="text-xs font-bold text-stone-400 uppercase tracking-wider">Banner Preview</p>
            {!settings.bannerActive && (
              <span className="text-[10px] font-bold uppercase text-amber-400">Hidden on storefront</span>
            )}
          </div>
          <div className="px-6 py-3 text-stone-200 text-xs text-center font-medium">
            {settings.bannerText || (
              <span className="text-stone-500 italic">
                {settings.freeShippingEnabled
                  ? `Free Shipping on orders over $${Number(settings.freeShippingThreshold || 0).toFixed(0)}`
                  : "No banner text set."}
              </span>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3 justify-end">
          <button
            type="button"
            onClick={handleReset}
            disabled={saving}
            className="text-sm font-semibold text-stone-600 border border-stone-200 px-4 py-2 rounded-xl hover:bg-stone-50 transition-colors disabled:opacity-50"
          >
            Reset to Defaults
          </button>
          <button
            type="submit"
            disabled={!dirty || saving}
            className="text-sm font-bold bg-stone-900 text-white px-6 py-2 rounded-xl hover:bg-stone-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {saving ? "Saving…" : dirty ? "💾 Save Settings" : "✓ Saved"}
          </button>
        </div>
      </form>
    </div>
  );
}
