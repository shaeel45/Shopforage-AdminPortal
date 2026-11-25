import React, { useEffect, useState } from "react";
import { useToast } from "../context/ToastContext";
import { defaultSettings } from "../data/adminData";
import { fetchStoreSettings, updateStoreSettings } from "../api";

function Field({ label, htmlFor, children }) {
  return (
    <div>
      <label
        htmlFor={htmlFor}
        className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-stone-600"
      >
        {label}
      </label>
      {children}
    </div>
  );
}

const inputClassName =
  "w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-stone-900";

function normalizeSettings(settings) {
  return Object.keys(defaultSettings).reduce(
    (normalized, key) => ({
      ...normalized,
      [key]: settings?.[key] ?? defaultSettings[key],
    }),
    {}
  );
}

function NumberField({ id, label, value, min = 0, max, step = "0.01", hint, onChange }) {
  return (
    <Field label={label} htmlFor={id}>
      <input
        id={id}
        type="number"
        min={min}
        max={max}
        step={step}
        required
        value={value}
        onChange={(event) =>
          onChange(event.target.value === "" ? "" : Number(event.target.value))
        }
        className={inputClassName}
      />
      {hint && <p className="mt-1 text-xs text-stone-400">{hint}</p>}
    </Field>
  );
}

function Toggle({ label, description, checked, onChange }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-stone-200 p-4">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-0.5 h-4 w-4 accent-stone-900"
      />
      <span>
        <span className="block text-sm font-semibold text-stone-800">{label}</span>
        <span className="mt-0.5 block text-xs text-stone-500">{description}</span>
      </span>
    </label>
  );
}

export default function Settings() {
  const { addToast } = useToast();
  const [settings, setSettings] = useState({ ...defaultSettings });
  const [dirty, setDirty] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let cancelled = false;

    fetchStoreSettings()
      .then((savedSettings) => {
        if (!cancelled) {
          setSettings(normalizeSettings(savedSettings));
          setDirty(false);
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setLoadError(error.message);
          addToast(`Could not load store settings: ${error.message}`, "error");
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
    setSettings((previous) => ({ ...previous, [key]: value }));
    setDirty(true);
    setLoadError("");
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const savedSettings = await updateStoreSettings(settings);
      setSettings(normalizeSettings(savedSettings));
      setDirty(false);
      setLoadError("");
      addToast("Store settings saved successfully!", "success");
    } catch (error) {
      addToast(`Could not save store settings: ${error.message}`, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setSettings(normalizeSettings(defaultSettings));
    setDirty(JSON.stringify(normalizeSettings(settings)) !== JSON.stringify(defaultSettings));
    setLoadError("");
    addToast("Defaults loaded. Save settings to apply them.", "info");
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className="text-2xl font-black tracking-tight text-stone-900">
          Store Settings
        </h2>
        <p className="mt-1 text-sm text-stone-500">
          Manage the branding, storefront banner, and shipping rules shown to customers.
        </p>
      </div>

      {loadError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          Saved settings could not be loaded ({loadError}). Defaults are shown;
          review them before saving.
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        <fieldset
          disabled={loading || saving}
          className="min-w-0 space-y-6 border-0 p-0"
        >
          <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
            <div className="border-b border-stone-100 bg-stone-50 px-6 py-4">
              <h3 className="font-extrabold tracking-tight text-stone-900">
                Store Identity
              </h3>
              <p className="mt-0.5 text-xs text-stone-500">
                Branding displayed in the storefront navigation.
              </p>
            </div>
            <div className="space-y-5 p-6">
              <Field label="Store Name" htmlFor="store-name">
                <input
                  id="store-name"
                  type="text"
                  maxLength={80}
                  required
                  value={settings.storeName}
                  onChange={(event) => update("storeName", event.target.value)}
                  className={inputClassName}
                />
              </Field>
              <Field label="Store Tagline" htmlFor="store-tagline">
                <input
                  id="store-tagline"
                  type="text"
                  maxLength={160}
                  value={settings.tagline}
                  onChange={(event) => update("tagline", event.target.value)}
                  className={inputClassName}
                />
              </Field>
              <Field label="Support Email" htmlFor="support-email">
                <input
                  id="support-email"
                  type="email"
                  required
                  value={settings.supportEmail}
                  onChange={(event) => update("supportEmail", event.target.value)}
                  className={inputClassName}
                />
              </Field>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
            <div className="border-b border-stone-100 bg-stone-50 px-6 py-4">
              <h3 className="font-extrabold tracking-tight text-stone-900">
                Promotions & Shipping
              </h3>
              <p className="mt-0.5 text-xs text-stone-500">
                Configure the banner and checkout shipping options.
              </p>
            </div>
            <div className="space-y-5 p-6">
              <Field label="Top Banner Text" htmlFor="banner-text">
                <textarea
                  id="banner-text"
                  maxLength={200}
                  value={settings.bannerText}
                  onChange={(event) => update("bannerText", event.target.value)}
                  rows={2}
                  className={`${inputClassName} resize-none`}
                />
                <p className="mt-1 text-xs text-stone-400">
                  When empty, the banner displays the free-shipping offer if enabled.
                </p>
              </Field>
              <Toggle
                label="Show top banner"
                description="Display the promotional or shipping message above the navigation."
                checked={settings.bannerActive}
                onChange={(value) => update("bannerActive", value)}
              />
              <Toggle
                label="Enable free shipping"
                description="Make standard shipping free when an order reaches the threshold."
                checked={settings.freeShippingEnabled}
                onChange={(value) => update("freeShippingEnabled", value)}
              />
              <NumberField
                id="free-shipping-threshold"
                label="Free Shipping Threshold"
                value={settings.freeShippingThreshold}
                hint="Order subtotal required for free standard shipping."
                onChange={(value) => update("freeShippingThreshold", value)}
              />
              <div className="grid gap-5 sm:grid-cols-2">
                <NumberField
                  id="standard-shipping-rate"
                  label="Standard Shipping Rate"
                  value={settings.standardShippingRate}
                  onChange={(value) => update("standardShippingRate", value)}
                />
                <NumberField
                  id="express-shipping-rate"
                  label="Express Shipping Rate"
                  value={settings.expressShippingRate}
                  onChange={(value) => update("expressShippingRate", value)}
                />
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <NumberField
                  id="handling-days"
                  label="Handling Days"
                  value={settings.handlingDays}
                  max={30}
                  step="1"
                  hint="Whole number from 0 to 30."
                  onChange={(value) => update("handlingDays", value)}
                />
                <Field label="Currency" htmlFor="currency">
                  <select
                    id="currency"
                    value={settings.currency}
                    onChange={(event) => update("currency", event.target.value)}
                    className={inputClassName}
                  >
                    {["USD", "EUR", "GBP", "CAD", "AUD"].map((currency) => (
                      <option key={currency} value={currency}>
                        {currency}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl bg-stone-900">
            <div className="border-b border-stone-700 px-6 py-3">
              <p className="text-xs font-bold uppercase tracking-wider text-stone-400">
                Banner Preview
              </p>
            </div>
            <div className="px-6 py-3 text-center text-xs font-medium text-stone-200">
              {!settings.bannerActive ? (
                <span className="text-stone-500 italic">Banner is disabled.</span>
              ) : (
                settings.bannerText.trim() ||
                (settings.freeShippingEnabled
                  ? `Free Shipping on orders over ${
                      { USD: "$", CAD: "$", AUD: "$", EUR: "€", GBP: "£" }[
                        settings.currency
                      ] || "$"
                    }${Number(settings.freeShippingThreshold).toFixed(0)}`
                  : <span className="text-stone-500 italic">No banner text set.</span>)
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={handleReset}
              className="rounded-xl border border-stone-200 px-4 py-2 text-sm font-semibold text-stone-600 transition-colors hover:bg-stone-50"
            >
              Reset to Defaults
            </button>
            <button
              type="submit"
              disabled={!dirty || loading || saving}
              className="flex items-center gap-2 rounded-xl bg-stone-900 px-6 py-2 text-sm font-bold text-white transition-colors hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {loading ? "Loading..." : saving ? "Saving..." : dirty ? "Save Settings" : "Saved"}
            </button>
          </div>
        </fieldset>
      </form>
    </div>
  );
}
