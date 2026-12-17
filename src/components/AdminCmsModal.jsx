import { useRef, useState } from 'react';
import {
  ArrowCounterClockwise,
  Briefcase,
  Check,
  DownloadSimple,
  Images,
  LockKey,
  Plus,
  Sliders,
  Trash,
  UploadSimple,
  User,
  X,
} from '@phosphor-icons/react';
import { Z_INDEX } from '../constants/zIndex';
import { usePortfolioData } from '../context/usePortfolioData';
import { AVAILABLE_IMAGE_PRESETS } from '../data/portfolioData';

const ACCENT_PRESETS = [
  { label: 'Signal Vermilion', hex: '#eb4a2d' },
  { label: 'Acid Lime', hex: '#bde620' },
  { label: 'Cobalt Electric', hex: '#3b82f6' },
  { label: 'Emerald Studio', hex: '#10b981' },
  { label: 'Amber Bronze', hex: '#d97706' },
];

const TABS = [
  { id: 'hero', label: 'Identity', icon: Sliders },
  { id: 'projects', label: 'Works', icon: Briefcase },
  { id: 'gallery', label: 'Archive', icon: Images },
  { id: 'about', label: 'About & Contact', icon: User },
  { id: 'security', label: 'Security & Backup', icon: LockKey },
];

export function AdminCmsModal({ onClose }) {
  const {
    data,
    persistData,
    updateSection,
    resetAll,
    verifyPasskey,
    updatePasskey,
    isSessionUnlocked,
    lockSession,
  } = usePortfolioData();

  const [unlocked, setUnlocked] = useState(() => isSessionUnlocked());
  const [passInput, setPassInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [activeTab, setActiveTab] = useState('hero');
  const [newPass, setNewPass] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const fileInputRef = useRef(null);

  const flashStatus = (msg) => {
    setStatusMsg(msg);
    window.setTimeout(() => setStatusMsg(''), 2500);
  };

  const handleUnlock = async (e) => {
    e.preventDefault();
    const ok = await verifyPasskey(passInput);
    if (ok) {
      setUnlocked(true);
      setAuthError('');
      setPassInput('');
    } else {
      setAuthError('Passkey tidak valid.');
    }
  };

  const handleLock = () => {
    lockSession();
    setUnlocked(false);
    onClose();
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'zaikchi-portfolio-data.json';
    a.click();
    URL.revokeObjectURL(url);
    flashStatus('JSON exported');
  };

  const handleImportJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (parsed && parsed.hero && Array.isArray(parsed.projects)) {
          persistData(parsed);
          flashStatus('JSON imported');
        } else {
          flashStatus('Invalid JSON format');
        }
      } catch {
        flashStatus('Failed to parse JSON');
      }
    };
    reader.readAsText(file);
  };

  const updateProjectField = (index, field, value) => {
    const next = data.projects.map((p, i) => (i === index ? { ...p, [field]: value } : p));
    updateSection('projects', next);
  };

  const addProject = () => {
    const next = [
      ...data.projects,
      {
        id: `project-${Date.now()}`,
        title: 'New Project',
        category: 'Web',
        subtitle: 'Interactive Concept',
        year: '2026',
        image: AVAILABLE_IMAGE_PRESETS[2],
        alt: 'New project showcase',
        layout: 'left',
        summary: 'Short editorial summary describing the visual concept and engineering.',
        deliverables: ['Design', 'Development'],
        liveUrl: '#gallery',
      },
    ];
    updateSection('projects', next);
    flashStatus('Project added');
  };

  const removeProject = (index) => {
    const next = data.projects.filter((_, i) => i !== index);
    updateSection('projects', next);
  };

  const updateGalleryField = (index, field, value) => {
    const next = data.gallery.map((g, i) => (i === index ? { ...g, [field]: value } : g));
    updateSection('gallery', next);
  };

  const addGalleryItem = () => {
    const next = [
      ...data.gallery,
      {
        id: `frame-${Date.now()}`,
        title: 'Untitled Frame',
        role: 'Visual Study',
        year: '2026',
        image: AVAILABLE_IMAGE_PRESETS[5],
        alt: 'Archive visual frame',
        ratio: 'portrait',
      },
    ];
    updateSection('gallery', next);
    flashStatus('Frame added');
  };

  const removeGalleryItem = (index) => {
    const next = data.gallery.filter((_, i) => i !== index);
    updateSection('gallery', next);
  };

  if (!unlocked) {
    return (
      <div
        className="fixed inset-0 bg-[#000000]/90 backdrop-blur-md flex items-center justify-center p-4"
        style={{ zIndex: Z_INDEX.modal }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Studio Passkey Gate"
          className="w-full max-w-sm rounded-[4px] bg-[var(--bg-elevated)] border border-[var(--border-dark)] p-6 text-[var(--ink-light)] shadow-2xl"
        >
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2.5">
              <LockKey size={18} weight="bold" className="text-[var(--accent)]" />
              <span className="font-[family-name:var(--font-display)] font-bold text-base">
                Studio Access
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close access gate"
              className="w-8 h-8 rounded-full border border-white/15 flex items-center justify-center hover:border-white/40 cursor-pointer"
            >
              <X size={15} weight="bold" />
            </button>
          </div>

          <form onSubmit={handleUnlock} className="flex flex-col gap-3">
            <label
              htmlFor="studio-passkey"
              className="text-xs font-[family-name:var(--font-mono)] uppercase tracking-[0.12em] text-[var(--ink-muted)]"
            >
              Passkey
            </label>
            <input
              id="studio-passkey"
              type="password"
              autoFocus
              value={passInput}
              onChange={(e) => setPassInput(e.target.value)}
              placeholder="Enter studio passkey"
              className="w-full rounded-[4px] bg-[var(--bg-dark)] border border-[var(--border-dark)] px-3.5 py-2.5 text-sm text-[var(--ink-light)] placeholder:text-white/30 focus:outline-none focus:border-[var(--accent)]"
            />
            {authError && <p className="text-xs text-[#ff6b57]">{authError}</p>}
            <button
              type="submit"
              className="mt-2 w-full rounded-full bg-[var(--accent)] text-[var(--accent-ink)] py-2.5 text-xs font-bold uppercase tracking-[0.1em] hover:brightness-110 cursor-pointer"
            >
              Unlock CMS
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 bg-[#000000]/88 backdrop-blur-md flex items-center justify-center p-3 md:p-8"
      style={{ zIndex: Z_INDEX.modal }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Zaikchi Hidden Admin CMS"
        className="w-full max-w-5xl h-[88dvh] rounded-[4px] bg-[var(--bg-elevated)] border border-[var(--border-dark)] text-[var(--ink-light)] flex flex-col overflow-hidden shadow-2xl"
      >
        {/* Top Bar */}
        <div className="px-5 py-4 border-b border-[var(--border-dark)] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <span className="font-[family-name:var(--font-display)] font-extrabold text-base tracking-tight">
              Studio CMS
            </span>
            {statusMsg && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-[4px] bg-[var(--accent)]/15 text-[var(--accent)] text-xs font-[family-name:var(--font-mono)]">
                <Check size={12} weight="bold" />
                {statusMsg}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleLock}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-1.5 text-xs hover:border-white/40 cursor-pointer"
            >
              <LockKey size={13} weight="bold" />
              <span>Lock</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close CMS"
              className="w-8 h-8 rounded-full border border-white/15 flex items-center justify-center hover:border-[var(--accent)] cursor-pointer"
            >
              <X size={15} weight="bold" />
            </button>
          </div>
        </div>

        {/* Body Layout */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12">
          {/* Sidebar Tabs */}
          <aside className="md:col-span-3 border-b md:border-b-0 md:border-r border-[var(--border-dark)] p-3 flex md:flex-col gap-1.5 overflow-x-auto">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-[4px] text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--accent)] text-[var(--accent-ink)] font-semibold'
                      : 'text-[var(--ink-muted)] hover:bg-white/5 hover:text-[var(--ink-light)]'
                  }`}
                >
                  <Icon size={15} weight="bold" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </aside>

          {/* Form Workspace */}
          <div className="md:col-span-9 p-5 md:p-7 overflow-y-auto flex flex-col gap-6">
            {activeTab === 'hero' && (
              <div className="flex flex-col gap-5">
                <h2 className="font-[family-name:var(--font-display)] text-lg font-bold">
                  Identity & Hero Settings
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Field
                    label="Brand Name"
                    value={data.hero.brandName}
                    onChange={(v) => updateSection('hero', { ...data.hero, brandName: v })}
                  />
                  <Field
                    label="Headline Line 1"
                    value={data.hero.headlineLine1}
                    onChange={(v) => updateSection('hero', { ...data.hero, headlineLine1: v })}
                  />
                  <Field
                    label="Headline Line 2"
                    value={data.hero.headlineLine2}
                    onChange={(v) => updateSection('hero', { ...data.hero, headlineLine2: v })}
                  />
                </div>

                <TextAreaField
                  label="Hero Statement"
                  value={data.hero.statement}
                  onChange={(v) => updateSection('hero', { ...data.hero, statement: v })}
                />

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Field
                    label="Primary CTA"
                    value={data.hero.ctaLabel}
                    onChange={(v) => updateSection('hero', { ...data.hero, ctaLabel: v })}
                  />
                  <Field
                    label="Location"
                    value={data.hero.location}
                    onChange={(v) => updateSection('hero', { ...data.hero, location: v })}
                  />
                  <SelectField
                    label="Hero Portrait"
                    value={data.hero.portrait}
                    options={AVAILABLE_IMAGE_PRESETS}
                    onChange={(v) => updateSection('hero', { ...data.hero, portrait: v })}
                  />
                </div>

                <div className="flex flex-col gap-2 pt-2">
                  <span className="text-xs font-[family-name:var(--font-mono)] uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                    Accent Color
                  </span>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {ACCENT_PRESETS.map((preset) => (
                      <button
                        key={preset.hex}
                        type="button"
                        onClick={() => updateSection('accentColor', preset.hex)}
                        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs cursor-pointer ${
                          data.accentColor === preset.hex
                            ? 'border-white text-white'
                            : 'border-white/15 text-[var(--ink-muted)]'
                        }`}
                      >
                        <span
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: preset.hex }}
                        />
                        <span>{preset.label}</span>
                      </button>
                    ))}
                    <input
                      type="color"
                      aria-label="Custom accent color"
                      value={data.accentColor}
                      onChange={(e) => updateSection('accentColor', e.target.value)}
                      className="w-9 h-8 rounded-[4px] bg-transparent border border-white/15 cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'projects' && (
              <div className="flex flex-col gap-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-[family-name:var(--font-display)] text-lg font-bold">
                    Selected Works ({data.projects.length})
                  </h2>
                  <button
                    type="button"
                    onClick={addProject}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] text-[var(--accent-ink)] px-4 py-2 text-xs font-bold uppercase tracking-[0.08em] cursor-pointer"
                  >
                    <Plus size={14} weight="bold" />
                    <span>Add Project</span>
                  </button>
                </div>

                <div className="flex flex-col gap-4">
                  {data.projects.map((proj, idx) => (
                    <div
                      key={proj.id}
                      className="p-4 rounded-[4px] bg-[var(--bg-dark)] border border-[var(--border-dark)] flex flex-col gap-4"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-[family-name:var(--font-mono)] text-xs text-[var(--accent)]">
                          {proj.title}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeProject(idx)}
                          aria-label={`Delete ${proj.title}`}
                          className="text-xs text-[#ff6b57] hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash size={14} weight="bold" />
                          <span>Remove</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                        <Field
                          label="Title"
                          value={proj.title}
                          onChange={(v) => updateProjectField(idx, 'title', v)}
                        />
                        <Field
                          label="Category"
                          value={proj.category}
                          onChange={(v) => updateProjectField(idx, 'category', v)}
                        />
                        <Field
                          label="Year"
                          value={proj.year}
                          onChange={(v) => updateProjectField(idx, 'year', v)}
                        />
                        <SelectField
                          label="Layout"
                          value={proj.layout}
                          options={['left', 'right', 'wide']}
                          onChange={(v) => updateProjectField(idx, 'layout', v)}
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Field
                          label="Subtitle"
                          value={proj.subtitle || ''}
                          onChange={(v) => updateProjectField(idx, 'subtitle', v)}
                        />
                        <SelectField
                          label="Image"
                          value={proj.image}
                          options={AVAILABLE_IMAGE_PRESETS}
                          onChange={(v) => updateProjectField(idx, 'image', v)}
                        />
                      </div>

                      <TextAreaField
                        label="Summary"
                        value={proj.summary}
                        onChange={(v) => updateProjectField(idx, 'summary', v)}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'gallery' && (
              <div className="flex flex-col gap-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-[family-name:var(--font-display)] text-lg font-bold">
                    Horizontal Filmstrip ({data.gallery.length})
                  </h2>
                  <button
                    type="button"
                    onClick={addGalleryItem}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] text-[var(--accent-ink)] px-4 py-2 text-xs font-bold uppercase tracking-[0.08em] cursor-pointer"
                  >
                    <Plus size={14} weight="bold" />
                    <span>Add Frame</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {data.gallery.map((item, idx) => (
                    <div
                      key={item.id}
                      className="p-4 rounded-[4px] bg-[var(--bg-dark)] border border-[var(--border-dark)] flex flex-col gap-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-[family-name:var(--font-mono)] text-xs text-[var(--accent)]">
                          {item.title}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeGalleryItem(idx)}
                          className="text-xs text-[#ff6b57] cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                      <Field
                        label="Title"
                        value={item.title}
                        onChange={(v) => updateGalleryField(idx, 'title', v)}
                      />
                      <div className="grid grid-cols-2 gap-3">
                        <Field
                          label="Role"
                          value={item.role}
                          onChange={(v) => updateGalleryField(idx, 'role', v)}
                        />
                        <SelectField
                          label="Ratio"
                          value={item.ratio || 'portrait'}
                          options={['portrait', 'landscape']}
                          onChange={(v) => updateGalleryField(idx, 'ratio', v)}
                        />
                      </div>
                      <SelectField
                        label="Image"
                        value={item.image}
                        options={AVAILABLE_IMAGE_PRESETS}
                        onChange={(v) => updateGalleryField(idx, 'image', v)}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'about' && (
              <div className="flex flex-col gap-5">
                <h2 className="font-[family-name:var(--font-display)] text-lg font-bold">
                  About & Contact Info
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field
                    label="About Heading"
                    value={data.about.heading}
                    onChange={(v) => updateSection('about', { ...data.about, heading: v })}
                  />
                  <SelectField
                    label="Avatar Image"
                    value={data.about.portrait}
                    options={AVAILABLE_IMAGE_PRESETS}
                    onChange={(v) => updateSection('about', { ...data.about, portrait: v })}
                  />
                </div>

                {data.about.paragraphs.map((p, idx) => (
                  <TextAreaField
                    key={idx}
                    label={`Bio Paragraph ${idx + 1}`}
                    value={p}
                    onChange={(v) => {
                      const next = data.about.paragraphs.map((item, i) => (i === idx ? v : item));
                      updateSection('about', { ...data.about, paragraphs: next });
                    }}
                  />
                ))}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <Field
                    label="Contact Heading"
                    value={data.contact.heading}
                    onChange={(v) => updateSection('contact', { ...data.contact, heading: v })}
                  />
                  <Field
                    label="Email"
                    value={data.contact.email}
                    onChange={(v) => updateSection('contact', { ...data.contact, email: v })}
                  />
                  <Field
                    label="Instagram URL"
                    value={data.contact.instagram}
                    onChange={(v) => updateSection('contact', { ...data.contact, instagram: v })}
                  />
                  <Field
                    label="GitHub URL"
                    value={data.contact.github}
                    onChange={(v) => updateSection('contact', { ...data.contact, github: v })}
                  />
                </div>
              </div>
            )}

            {activeTab === 'security' && (
              <div className="flex flex-col gap-6">
                <h2 className="font-[family-name:var(--font-display)] text-lg font-bold">
                  Security & Data Backup
                </h2>

                <div className="p-4 rounded-[4px] bg-[var(--bg-dark)] border border-[var(--border-dark)] flex flex-col gap-3">
                  <span className="text-xs font-[family-name:var(--font-mono)] uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                    Update Studio Passkey
                  </span>
                  <div className="flex flex-wrap gap-3">
                    <input
                      type="password"
                      value={newPass}
                      onChange={(e) => setNewPass(e.target.value)}
                      placeholder="New passkey (min 4 chars)"
                      className="flex-1 min-w-[200px] rounded-[4px] bg-[var(--bg-elevated)] border border-[var(--border-dark)] px-3.5 py-2 text-sm text-[var(--ink-light)] focus:outline-none focus:border-[var(--accent)]"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await updatePasskey(newPass);
                        if (ok) {
                          setNewPass('');
                          flashStatus('Passkey updated');
                        } else {
                          flashStatus('Min 4 characters');
                        }
                      }}
                      className="rounded-full bg-[var(--accent)] text-[var(--accent-ink)] px-5 py-2 text-xs font-bold uppercase tracking-[0.08em] cursor-pointer"
                    >
                      Save Passkey
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="inline-flex items-center gap-2 rounded-full border border-[var(--border-dark)] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.08em] hover:border-[var(--accent)] cursor-pointer"
                  >
                    <DownloadSimple size={15} weight="bold" />
                    <span>Export JSON</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-full border border-[var(--border-dark)] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.08em] hover:border-[var(--accent)] cursor-pointer"
                  >
                    <UploadSimple size={15} weight="bold" />
                    <span>Import JSON</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json"
                    onChange={handleImportJson}
                    className="hidden"
                  />

                  <button
                    type="button"
                    onClick={() => {
                      resetAll();
                      flashStatus('Reset to defaults');
                    }}
                    className="inline-flex items-center gap-2 rounded-full border border-[#ff6b57]/40 text-[#ff6b57] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.08em] hover:bg-[#ff6b57]/10 cursor-pointer"
                  >
                    <ArrowCounterClockwise size={15} weight="bold" />
                    <span>Reset All</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({ label, value, onChange }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[11px] font-[family-name:var(--font-mono)] uppercase tracking-[0.1em] text-[var(--ink-muted)]">
        {label}
      </span>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-[4px] bg-[var(--bg-elevated)] border border-[var(--border-dark)] px-3 py-2 text-sm text-[var(--ink-light)] focus:outline-none focus:border-[var(--accent)]"
      />
    </label>
  );
}

function TextAreaField({ label, value, onChange }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[11px] font-[family-name:var(--font-mono)] uppercase tracking-[0.1em] text-[var(--ink-muted)]">
        {label}
      </span>
      <textarea
        rows={3}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-[4px] bg-[var(--bg-elevated)] border border-[var(--border-dark)] px-3 py-2 text-sm text-[var(--ink-light)] focus:outline-none focus:border-[var(--accent)] resize-y"
      />
    </label>
  );
}

function SelectField({ label, value, options, onChange }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[11px] font-[family-name:var(--font-mono)] uppercase tracking-[0.1em] text-[var(--ink-muted)]">
        {label}
      </span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-[4px] bg-[var(--bg-elevated)] border border-[var(--border-dark)] px-3 py-2 text-sm text-[var(--ink-light)] focus:outline-none focus:border-[var(--accent)]"
      >
        {options.map((opt) => (
          <option key={opt} value={opt} className="bg-[#000000]">
            {opt}
          </option>
        ))}
      </select>
    </label>
  );
}

export default AdminCmsModal;
