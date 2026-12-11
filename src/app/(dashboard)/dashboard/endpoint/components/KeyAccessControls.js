"use client";

// Per-API-key access control on the Endpoint page.
//
// A compact panel under each key: a status badge ("All models" / "Restricted ·
// N allowed") plus a "Restrict access" switch. Turning the switch on opens the
// model picker straight away and the key is only saved as restricted once the
// first entry is picked, so a key is never left locked out by accident.
// Entries are picked with the shared ModelSelectModal (combos first, then
// models) and shown as removable chips.
import { useEffect, useMemo, useRef, useState } from "react";
import PropTypes from "prop-types";
import { Toggle, ModelSelectModal } from "@/shared/components";
import { KEY_ACCESS_MAX_ENTRIES } from "@/shared/constants/keyAccess.js";

// Chips shown before the rest collapse behind "+N more".
const COLLAPSED_CHIPS = 8;

const NO_ENTRIES = [];
const lower = (value) => String(value).toLowerCase();

export default function KeyAccessControls({ apiKey, onChange, onRequestUnrestrict, inline = false }) {
  const serverRestricted = apiKey.access?.restricted ?? false;
  const serverAllow = apiKey.access?.allow ?? NO_ENTRIES;
  const access = useMemo(() => ({ restricted: serverRestricted, allow: serverAllow }), [serverRestricted, serverAllow]);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [activeProviders, setActiveProviders] = useState([]);
  const [modelAliases, setModelAliases] = useState({});
  // Switch was turned on but nothing is saved yet (waiting for a first pick).
  const [pendingRestrict, setPendingRestrict] = useState(false);
  // Optimistic value shown while saves are in flight.
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [expanded, setExpanded] = useState(false);

  // Latest desired state (survives rapid successive picks) and a promise chain
  // that keeps the PUTs in order.
  const latest = useRef({ restricted: access.restricted, allow: access.allow });
  const chain = useRef(Promise.resolve());
  const inflight = useRef(0);
  const failed = useRef(false);
  const accessRef = useRef(access);

  // Follow the server value whenever nothing is being saved.
  useEffect(() => {
    accessRef.current = access;
    if (inflight.current === 0) latest.current = { restricted: access.restricted, allow: access.allow };
  }, [access]);

  const shown = draft || access;
  const restricted = shown.restricted;
  const allow = shown.allow;

  const commit = (next) => {
    latest.current = next;
    setDraft(next);
    setSaving(true);
    setError(null);
    inflight.current += 1;
    chain.current = chain.current
      .then(() => onChange(next))
      .then((err) => {
        if (err) {
          failed.current = true;
          setError(typeof err === "string" ? err : "Could not save access settings.");
        }
      })
      .catch(() => {
        failed.current = true;
        setError("Could not save access settings.");
      })
      .finally(() => {
        inflight.current -= 1;
        if (inflight.current === 0) {
          // A failed save leaves the server value untouched: drop the optimistic one.
          if (failed.current) latest.current = { restricted: accessRef.current.restricted, allow: accessRef.current.allow };
          failed.current = false;
          setDraft(null);
          setSaving(false);
        }
      });
  };

  const openPicker = async () => {
    setPickerOpen(true);
    // Same sources the combo editor feeds the picker with.
    try {
      const [providersRes, aliasRes] = await Promise.all([fetch("/api/providers"), fetch("/api/models/alias")]);
      if (providersRes.ok) setActiveProviders((await providersRes.json()).connections || []);
      if (aliasRes.ok) setModelAliases((await aliasRes.json()).aliases || {});
    } catch (loadError) {
      console.log("Error loading picker data:", loadError);
    }
  };

  const closePicker = () => {
    setPickerOpen(false);
    // Closed without picking anything: the key stays unrestricted.
    setPendingRestrict(false);
  };

  const addMany = (models) => {
    const base = latest.current.allow;
    const seen = new Set(base.map(lower));
    const next = [...base];
    for (const model of models) {
      const value = model?.value;
      if (value && !seen.has(lower(value))) {
        seen.add(lower(value));
        next.push(value);
      }
    }
    if (next.length === base.length) return;
    if (next.length > KEY_ACCESS_MAX_ENTRIES) {
      setError(`A key can allow at most ${KEY_ACCESS_MAX_ENTRIES} combos/models.`);
      return;
    }
    setPendingRestrict(false);
    commit({ restricted: true, allow: next });
  };

  const removeMany = (values) => {
    const drop = new Set(values.filter(Boolean).map(lower));
    if (drop.size === 0) return;
    const base = latest.current.allow;
    const next = base.filter((entry) => !drop.has(lower(entry)));
    if (next.length !== base.length) commit({ restricted: true, allow: next });
  };

  const handleToggle = (checked) => {
    setError(null);
    if (checked) {
      setPendingRestrict(true);
      openPicker();
    } else if (allow.length > 0) {
      onRequestUnrestrict(allow.length);
    } else {
      setPendingRestrict(false);
      commit({ restricted: false, allow: [] });
    }
  };

  const switchOn = restricted || pendingRestrict;
  const visibleChips = expanded ? allow : allow.slice(0, COLLAPSED_CHIPS);
  const hiddenCount = allow.length - visibleChips.length;

  let badge;
  if (restricted && allow.length === 0) {
    badge = { icon: "block", text: "Restricted · nothing allowed", cls: "border-orange-500/30 bg-orange-500/10 text-orange-500" };
  } else if (restricted) {
    badge = { icon: "lock", text: `Restricted · ${allow.length} allowed`, cls: "border-brand-500/30 bg-brand-500/10 text-primary" };
  } else if (pendingRestrict) {
    badge = { icon: "lock_clock", text: "Pick at least one to restrict", cls: "border-dashed border-brand-500/40 text-primary" };
  } else {
    badge = { icon: "lock_open", text: "All models allowed", cls: "border-black/10 text-text-muted dark:border-white/10" };
  }

  return (
    <div className={`${inline ? "" : "mt-2 "}rounded-lg border border-black/5 bg-black/[0.02] p-2 dark:border-white/5 dark:bg-white/[0.02]`} data-testid="key-access">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${badge.cls}`}>
          <span className="material-symbols-outlined leading-none" style={{ fontSize: "14px" }}>{badge.icon}</span>
          {badge.text}
          {saving && (
            <span className="material-symbols-outlined animate-spin leading-none" style={{ fontSize: "12px" }} aria-label="Saving">
              progress_activity
            </span>
          )}
        </span>
        <Toggle size="sm" checked={switchOn} label="Restrict access" onChange={handleToggle} />
      </div>

      {restricted && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {allow.length === 0 && (
            <span className="text-xs text-orange-500">This key can call nothing. Add a combo or model to let it through.</span>
          )}
          {visibleChips.map((entry) => (
            <span key={entry} className="flex items-center gap-1 rounded-xl border border-brand-500/30 bg-brand-500/10 px-2 py-0.5 font-mono text-xs text-text-main">
              {entry}
              <button
                type="button"
                onClick={() => removeMany([entry])}
                className="rounded text-text-muted hover:text-red-500"
                title={`Remove ${entry}`}
                aria-label={`Remove ${entry}`}
              >
                <span className="material-symbols-outlined leading-none" style={{ fontSize: "12px" }}>close</span>
              </button>
            </span>
          ))}
          {hiddenCount > 0 && (
            <button type="button" onClick={() => setExpanded(true)} className="rounded-xl px-2 py-0.5 text-xs font-medium text-text-muted hover:text-primary">
              +{hiddenCount} more
            </button>
          )}
          {expanded && allow.length > COLLAPSED_CHIPS && (
            <button type="button" onClick={() => setExpanded(false)} className="rounded-xl px-2 py-0.5 text-xs font-medium text-text-muted hover:text-primary">
              Show less
            </button>
          )}
          <button
            type="button"
            onClick={openPicker}
            className="flex items-center gap-0.5 rounded-xl border border-dashed border-black/10 px-2 py-0.5 text-xs font-medium text-primary hover:border-brand-500/50 dark:border-white/10"
          >
            <span className="material-symbols-outlined leading-none" style={{ fontSize: "14px" }}>add</span>
            Add combo or model
          </button>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-2 flex items-center gap-1 text-xs text-red-500">
          <span className="material-symbols-outlined leading-none" style={{ fontSize: "14px" }}>error</span>
          {error}
        </p>
      )}

      {pickerOpen && (
        <ModelSelectModal
          isOpen={pickerOpen}
          onClose={closePicker}
          onSelect={(model) => addMany([model])}
          onDeselect={(model) => removeMany([model?.value])}
          onSelectBatch={addMany}
          onDeselectBatch={(models) => removeMany(models.map((model) => model?.value))}
          activeProviders={activeProviders}
          modelAliases={modelAliases}
          title={`Allowed for "${apiKey.name}"`}
          addedModelValues={allow}
          closeOnSelect={false}
        />
      )}
    </div>
  );
}

KeyAccessControls.propTypes = {
  apiKey: PropTypes.shape({
    id: PropTypes.string.isRequired,
    name: PropTypes.string,
    access: PropTypes.shape({ restricted: PropTypes.bool, allow: PropTypes.arrayOf(PropTypes.string) }),
  }).isRequired,
  // Persist { restricted, allow }; resolve to null on success or an error message.
  onChange: PropTypes.func.isRequired,
  // Called with the allow-list size when the user switches restriction off while entries exist.
  onRequestUnrestrict: PropTypes.func.isRequired,
  inline: PropTypes.bool,
};
