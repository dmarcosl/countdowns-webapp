import React, { useEffect, useMemo, useState } from 'react';
import { Icon, IconName } from './icons';

type ViewMode = 'list' | 'grid';

type Countdown = {
  id: string;
  name: string;
  totalSeconds: number;
  remainingSeconds: number;
  themeId: string;
  order: number;
  isRunning: boolean;
  isPaused: boolean;
  lastTimestamp?: number;
  endTimestamp?: number;
  finishedAt?: number;
};

type ThemeOption = {
  id: string;
  background: string;
  foreground: string;
  muted: string;
};

type Preferences = {
  viewMode: ViewMode;
  isDark: boolean;
};

type Language = 'es' | 'en';

type Strings = {
  title: string;
  empty: string;
  deleteTitle: string;
  deleteMessage: string;
  deleteCancel: string;
  deleteConfirm: string;
  nameLabel: string;
  hours: string;
  minutes: string;
  seconds: string;
  theme: string;
  add: string;
  editToggle: string;
  darkMode: string;
  lightMode: string;
  defaultName: string;
  themes: Record<string, string>;
};

const translations: Record<Language, Strings> = {
  es: {
    title: '',
    empty: 'Crea tu primer countdown',
    deleteTitle: 'Eliminar countdown',
    deleteMessage: '¿Seguro que quieres eliminar "{name}"?',
    deleteCancel: 'Cancelar',
    deleteConfirm: 'Eliminar',
    nameLabel: 'Nombre',
    hours: 'Horas',
    minutes: 'Min',
    seconds: 'Seg',
    theme: 'Tema',
    add: 'Añadir',
    editToggle: 'Editar',
    darkMode: 'Activar modo oscuro',
    lightMode: 'Activar modo claro',
    defaultName: 'Cuenta atrás',
    themes: {
      dawn: 'Amanecer',
      pastel: 'Pastel',
      breeze: 'Brisa',
      cream: 'Crema',
      mint: 'Menta',
      midnight: 'Medianoche',
      neon: 'Neón',
      dusk: 'Anochecer',
      slate: 'Pizarra',
      abyss: 'Abismo',
    },
  },
  en: {
    title: '',
    empty: 'Create your first countdown',
    deleteTitle: 'Delete countdown',
    deleteMessage: 'Are you sure you want to delete "{name}"?',
    deleteCancel: 'Cancel',
    deleteConfirm: 'Delete',
    nameLabel: 'Name',
    hours: 'Hours',
    minutes: 'Min',
    seconds: 'Sec',
    theme: 'Theme',
    add: 'Add',
    editToggle: 'Edit',
    darkMode: 'Enable dark mode',
    lightMode: 'Enable light mode',
    defaultName: 'Countdown',
    themes: {
      dawn: 'Dawn',
      pastel: 'Pastel',
      breeze: 'Breeze',
      cream: 'Cream',
      mint: 'Mint',
      midnight: 'Midnight',
      neon: 'Neon',
      dusk: 'Dusk',
      slate: 'Slate',
      abyss: 'Abyss',
    },
  },
};

const STORAGE_KEY = 'countdown:items:web:v1';
const PREFS_KEY = 'countdown:prefs:web:v1';

const themes: ThemeOption[] = [
  { id: 'dawn', background: '#fff5e6', foreground: '#c2410c', muted: '#f9d3b4' },
  { id: 'pastel', background: '#fdf1f8', foreground: '#be185d', muted: '#f6c6de' },
  { id: 'breeze', background: '#eef7ff', foreground: '#2563eb', muted: '#cbdcff' },
  { id: 'cream', background: '#fef9f3', foreground: '#b45309', muted: '#f6d9ab' },
  { id: 'mint', background: '#ecfdf3', foreground: '#15803d', muted: '#c3f0d4' },
  { id: 'midnight', background: '#101c36', foreground: '#60a5fa', muted: '#1b2a4a' },
  { id: 'neon', background: '#11212b', foreground: '#22d3ee', muted: '#1e3645' },
  { id: 'dusk', background: '#261a2f', foreground: '#f472b6', muted: '#3a243d' },
  { id: 'slate', background: '#1a1f2b', foreground: '#9ca3af', muted: '#2a3140' },
  { id: 'abyss', background: '#13141f', foreground: '#a855f7', muted: '#242437' },
];

const formatFullTime = (totalSeconds: number) => {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (value: number) => value.toString().padStart(2, '0');
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
};

const formatDisplayTime = (totalSeconds: number, running: boolean) => {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (value: number) => value.toString().padStart(2, '0');

  if (!running) return formatFullTime(totalSeconds);
  if (hours > 0) return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  if (minutes > 0) {
    if (minutes === 1 && seconds === 0) return '60';
    return `${pad(minutes)}:${pad(seconds)}`;
  }
  return seconds.toString();
};

const secondsFromParts = (hours: number, minutes: number, seconds: number) =>
  hours * 3600 + minutes * 60 + seconds;

const splitTime = (totalSeconds: number) => {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { hours, minutes, seconds };
};

const invertHexColor = (hex: string) => {
  const cleaned = hex.replace('#', '');
  const expanded =
    cleaned.length === 3 ? cleaned.split('').map((c) => c + c).join('') : cleaned.padEnd(6, '0');
  const value = Number.parseInt(expanded, 16);
  if (Number.isNaN(value)) return '#ffffff';
  const inverted = 0xffffff ^ value;
  return `#${inverted.toString(16).padStart(6, '0')}`;
};

const normalizeCountdowns = (items: Countdown[]): Countdown[] => {
  const now = Date.now();
  const withDefaults = items.map((item, idx) => ({
    ...item,
    totalSeconds: item.totalSeconds ?? item.remainingSeconds ?? 0,
    remainingSeconds: item.remainingSeconds ?? item.totalSeconds ?? 0,
    order: typeof item.order === 'number' ? item.order : idx,
    isRunning: item.isRunning ?? false,
    isPaused: item.isPaused ?? false,
  }));

  const ordered = [...withDefaults].sort((a, b) => a.order - b.order);
  return ordered.map((item, idx) => {
    let remainingSeconds = item.remainingSeconds;
    let endTimestamp = item.endTimestamp;
    let finishedAt = item.finishedAt;
    let isRunning = item.isRunning;
    let isPaused = item.isPaused;

    if (isRunning && !isPaused) {
      if (!endTimestamp) {
        endTimestamp = now + remainingSeconds * 1000;
      }
      if (endTimestamp <= now) {
        remainingSeconds = 0;
        isRunning = false;
        isPaused = false;
        finishedAt = now;
        endTimestamp = undefined;
      }
    } else {
      endTimestamp = undefined;
    }

    if (finishedAt && now - finishedAt >= 3000) {
      return {
        ...item,
        order: idx,
        remainingSeconds: item.totalSeconds,
        finishedAt: undefined,
        endTimestamp: undefined,
        isRunning: false,
        isPaused: false,
      };
    }
    return {
      ...item,
      order: idx,
      remainingSeconds,
      endTimestamp,
      finishedAt,
      isRunning,
      isPaused,
    };
  });
};

const createDefaultCountdowns = (t: Strings): Countdown[] => {
  const seed: Countdown[] = [
    {
      id: '35s',
      name: '35s',
      totalSeconds: 35,
      remainingSeconds: 35,
      themeId: 'midnight',
      order: 0,
      isRunning: false,
      isPaused: false,
    },
    {
      id: '60s',
      name: '60s',
      totalSeconds: 60,
      remainingSeconds: 60,
      themeId: 'dusk',
      order: 1,
      isRunning: false,
      isPaused: false,
    },
    {
      id: '90s',
      name: '90s',
      totalSeconds: 90,
      remainingSeconds: 90,
      themeId: 'abyss',
      order: 2,
      isRunning: false,
      isPaused: false,
    },
    {
      id: '120s',
      name: '120s',
      totalSeconds: 120,
      remainingSeconds: 120,
      themeId: 'slate',
      order: 3,
      isRunning: false,
      isPaused: false,
    },
  ];

  return normalizeCountdowns(seed);
};

const themeById = (id: string) => themes.find((theme) => theme.id === id) ?? themes[0];

const IconButton = ({
  icon,
  color,
  background,
  onPress,
  disabled = false,
  fullHeight = false,
  size = 20,
  ariaLabel,
}: {
  icon: IconName;
  color: string;
  background?: string;
  onPress: () => void;
  size?: number;
  disabled?: boolean;
  fullHeight?: boolean;
  ariaLabel?: string;
}) => (
  <button
    type="button"
    className="icon-button"
    onClick={(event) => {
      event.stopPropagation();
      if (disabled) return;
      onPress();
    }}
    style={{ backgroundColor: background ?? 'rgba(255,255,255,0.35)', color, flex: fullHeight ? 1 : undefined }}
    disabled={disabled}
    aria-label={ariaLabel}
  >
    <Icon name={icon} size={size} />
  </button>
);

const useLanguage = () => {
  const locale = typeof navigator !== 'undefined' ? navigator.language : 'en';
  const language: Language = locale.toLowerCase().startsWith('es') ? 'es' : 'en';
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  return language;
};

export default function App() {
  const language = useLanguage();
  const t = translations[language];

  const [countdowns, setCountdowns] = useState<Countdown[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [loaded, setLoaded] = useState(false);
  const [tick, setTick] = useState(Date.now());
  const [showEditControls, setShowEditControls] = useState(false);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    try {
      const storedCountdowns = localStorage.getItem(STORAGE_KEY);
      const storedPrefs = localStorage.getItem(PREFS_KEY);

      if (storedCountdowns) {
        const parsed: Countdown[] = JSON.parse(storedCountdowns);
        setCountdowns(normalizeCountdowns(parsed));
      } else {
        setCountdowns(createDefaultCountdowns(t));
      }

      if (storedPrefs) {
        const parsedPrefs: Preferences = JSON.parse(storedPrefs);
        setViewMode(parsedPrefs.viewMode ?? 'list');
        setIsDark(parsedPrefs.isDark ?? false);
      }
    } catch (error) {
      console.warn('Storage load failed, using defaults', error);
      setCountdowns(createDefaultCountdowns(t));
    } finally {
      setLoaded(true);
    }
  }, [t]);

  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(countdowns));
  }, [countdowns, loaded]);

  useEffect(() => {
    if (!loaded) return;
    const prefs: Preferences = { viewMode, isDark };
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  }, [viewMode, isDark, loaded]);

  useEffect(() => {
    document.body.classList.toggle('modal-open', !!selectedId);
  }, [selectedId]);

  useEffect(() => {
    document.body.classList.toggle('theme-dark', isDark);
  }, [isDark]);

  const triggerFinishFeedback = (ids: string[]) => {
    if (!ids.length) return;
    if (navigator.vibrate) {
      navigator.vibrate(200);
    }
  };

  useEffect(() => {
    const interval = window.setInterval(() => {
      const finished: string[] = [];
      const now = Date.now();
      setTick(now);
      setCountdowns((prev) =>
        prev.map((item) => {
          if (item.finishedAt) {
            if (now - item.finishedAt >= 3000) {
              return {
                ...item,
                remainingSeconds: item.totalSeconds,
                finishedAt: undefined,
                endTimestamp: undefined,
                lastTimestamp: now,
              };
            }
            return item;
          }
          if (!item.isRunning || item.isPaused) return item;
          const endTimestamp = item.endTimestamp ?? now + item.remainingSeconds * 1000;
          const remaining = Math.max(0, Math.ceil((endTimestamp - now) / 1000));
          if (remaining === 0 && item.remainingSeconds > 0) {
            finished.push(item.id);
            return {
              ...item,
              remainingSeconds: 0,
              isRunning: false,
              isPaused: false,
              finishedAt: now,
              endTimestamp: undefined,
              lastTimestamp: now,
            };
          }
          if (remaining === item.remainingSeconds && endTimestamp === item.endTimestamp) {
            return item;
          }
          return { ...item, remainingSeconds: remaining, endTimestamp, lastTimestamp: now };
        }),
      );
      if (finished.length) triggerFinishFeedback(finished);
    }, 250);

    return () => window.clearInterval(interval);
  }, []);

  const sortedCountdowns = useMemo(
    () => [...countdowns].sort((a, b) => a.order - b.order),
    [countdowns],
  );

  const addCountdown = () => {
    const id = `cd-${Date.now()}-${Math.round(Math.random() * 1000)}`;
    const nextOrder = countdowns.length;
    const theme = themes[nextOrder % themes.length];
    const newItem: Countdown = {
      id,
      name: `${t.defaultName} ${nextOrder + 1}`,
      totalSeconds: 5 * 60,
      remainingSeconds: 5 * 60,
      themeId: theme.id,
      order: nextOrder,
      isRunning: false,
      isPaused: false,
    };
    setCountdowns((prev) => [...prev, newItem]);
    setSelectedId(id);
  };

  const updateCountdown = (id: string, updater: (c: Countdown) => Countdown) => {
    setCountdowns((prev) => prev.map((c) => (c.id === id ? updater(c) : c)));
  };

  const startCountdown = (id: string) => {
    updateCountdown(id, (c) => {
      const remaining = c.remainingSeconds || c.totalSeconds;
      return {
        ...c,
        isRunning: true,
        isPaused: false,
        remainingSeconds: remaining,
        finishedAt: undefined,
        endTimestamp: Date.now() + remaining * 1000,
        lastTimestamp: Date.now(),
      };
    });
  };

  const pauseCountdown = (id: string) => {
    updateCountdown(id, (c) => ({
      ...c,
      isPaused: true,
      finishedAt: undefined,
      remainingSeconds: c.endTimestamp
        ? Math.max(0, Math.ceil((c.endTimestamp - Date.now()) / 1000))
        : c.remainingSeconds,
      endTimestamp: undefined,
      lastTimestamp: Date.now(),
    }));
  };

  const resumeCountdown = (id: string) => {
    updateCountdown(id, (c) => ({
      ...c,
      isRunning: true,
      isPaused: false,
      finishedAt: undefined,
      endTimestamp: Date.now() + c.remainingSeconds * 1000,
      lastTimestamp: Date.now(),
    }));
  };

  const stopCountdown = (id: string) => {
    updateCountdown(id, (c) => ({
      ...c,
      isRunning: false,
      isPaused: false,
      remainingSeconds: c.totalSeconds,
      finishedAt: undefined,
      endTimestamp: undefined,
      lastTimestamp: Date.now(),
    }));
  };

  const changeTime = (id: string, hours: number, minutes: number, seconds: number) => {
    const total = secondsFromParts(hours, minutes, seconds);
    updateCountdown(id, (c) => {
      const updatedRemaining =
        c.isRunning && !c.isPaused
          ? Math.min(Math.max(1, total), c.remainingSeconds)
          : total;
      return {
        ...c,
        totalSeconds: total,
        remainingSeconds: updatedRemaining,
        finishedAt: undefined,
        endTimestamp: c.isRunning && !c.isPaused ? Date.now() + updatedRemaining * 1000 : undefined,
      };
    });
  };

  const changeTheme = (id: string, themeId: string) => {
    updateCountdown(id, (c) => ({ ...c, themeId }));
  };

  const deleteCountdown = (id: string) => {
    const target = countdowns.find((c) => c.id === id);
    if (!target) return;
    const message = t.deleteMessage.replace('{name}', target.name);
    const confirmed = window.confirm(message);
    if (!confirmed) return;
    setCountdowns((prev) => prev.filter((c) => c.id !== id).map((c, idx) => ({ ...c, order: idx })));
    if (selectedId === id) setSelectedId(null);
  };

  const renameCountdown = (id: string, nextName: string) => {
    const trimmed = nextName.trim();
    if (!trimmed) return;
    setCountdowns((prev) => prev.map((c) => (c.id === id ? { ...c, name: trimmed } : c)));
  };

  const moveCountdown = (id: string, direction: 'up' | 'down') => {
    setCountdowns((prev) => {
      const ordered = [...prev].sort((a, b) => a.order - b.order);
      const index = ordered.findIndex((c) => c.id === id);
      if (index < 0) return prev;
      const target = direction === 'up' ? index - 1 : index + 1;
      if (target < 0 || target >= ordered.length) return prev;
      [ordered[index], ordered[target]] = [ordered[target], ordered[index]];
      return ordered.map((item, order) => ({ ...item, order }));
    });
  };

  const selectedCountdown = useMemo(
    () => countdowns.find((c) => c.id === selectedId) ?? null,
    [countdowns, selectedId],
  );

  return (
    <div className="app">
      <header className="header">
        <h1 className="header-title">{t.title}</h1>
        <div className="header-actions">
          <button
            type="button"
            className="header-button"
            onClick={() => setViewMode((prev) => (prev === 'list' ? 'grid' : 'list'))}
            aria-label={viewMode === 'list' ? 'Grid' : 'List'}
          >
            <Icon name={viewMode === 'list' ? 'grid' : 'list'} size={20} />
          </button>
          <button
            type="button"
            className={`header-button ${showEditControls ? 'active' : ''}`}
            onClick={() => setShowEditControls((prev) => !prev)}
            aria-label={t.editToggle}
          >
            <Icon name="pencil" size={18} />
          </button>
          <button
            type="button"
            className={`header-button ${isDark ? 'active' : ''}`}
            onClick={() => setIsDark((prev) => !prev)}
            aria-label={isDark ? t.lightMode : t.darkMode}
          >
            <Icon name={isDark ? 'bulb-off' : 'bulb-on'} size={20} />
          </button>
          <button type="button" className="header-button" onClick={addCountdown} aria-label={t.add}>
            <Icon name="add" size={22} />
          </button>
        </div>
      </header>

      <div className="list-wrapper">
        {sortedCountdowns.length === 0 ? (
          <div className="empty-state">
            <Icon name="stop" size={26} />
            <span>{t.empty}</span>
          </div>
        ) : (
          <div className={`countdown-list ${viewMode === 'grid' ? 'grid' : ''}`}>
            {sortedCountdowns.map((item) => {
              const theme = themeById(item.themeId);
              const isFinished = !!item.finishedAt;
              const displayTime = isFinished
                ? formatFullTime(0)
                : formatDisplayTime(item.isRunning ? item.remainingSeconds : item.totalSeconds, item.isRunning);
              const blinkStep = isFinished ? Math.floor((tick - (item.finishedAt ?? 0)) / 1000) : 0;
              const shouldBlink = isFinished && blinkStep >= 0 && blinkStep < 3 && blinkStep % 2 === 0;
              const timeColor = shouldBlink ? invertHexColor(theme.foreground) : theme.foreground;
              return (
                <div
                  key={item.id}
                  className="card"
                  style={
                    {
                      '--card-bg': theme.background,
                      '--card-fg': theme.foreground,
                    } as React.CSSProperties
                  }
                  onClick={() => setSelectedId(item.id)}
                >
                  <div className="card-content">
                    <div className="card-header">
                      <div>
                        <p className="card-title" style={{ color: theme.foreground }} title={item.name}>
                          {item.name}
                        </p>
                        <p className="card-time" style={{ color: timeColor }}>
                          {displayTime}
                        </p>
                      </div>
                    </div>
                    <div className="card-actions">
                      {!item.isRunning && (
                        <IconButton
                          icon="play"
                          color={theme.foreground}
                          onPress={() => startCountdown(item.id)}
                          ariaLabel="Play"
                        />
                      )}
                      {item.isRunning && (
                        <>
                          <IconButton
                            icon="stop"
                            color={theme.foreground}
                            onPress={() => stopCountdown(item.id)}
                            background={theme.muted}
                            ariaLabel="Stop"
                          />
                          <IconButton
                            icon={item.isPaused ? 'play' : 'pause'}
                            color={theme.foreground}
                            onPress={() => (item.isPaused ? resumeCountdown(item.id) : pauseCountdown(item.id))}
                            background={theme.muted}
                            ariaLabel={item.isPaused ? 'Resume' : 'Pause'}
                          />
                        </>
                      )}
                    </div>
                  </div>
                  {showEditControls && (
                    <div className="card-controls">
                      <IconButton
                        icon="chevron-up"
                        color={theme.foreground}
                        onPress={() => moveCountdown(item.id, 'up')}
                        background={theme.muted}
                        disabled={sortedCountdowns[0]?.id === item.id}
                        fullHeight
                        ariaLabel="Move up"
                      />
                      <IconButton
                        icon="trash"
                        color={theme.foreground}
                        onPress={() => deleteCountdown(item.id)}
                        background={theme.muted}
                        fullHeight
                        ariaLabel="Delete"
                      />
                      <IconButton
                        icon="chevron-down"
                        color={theme.foreground}
                        onPress={() => moveCountdown(item.id, 'down')}
                        background={theme.muted}
                        disabled={sortedCountdowns[sortedCountdowns.length - 1]?.id === item.id}
                        fullHeight
                        ariaLabel="Move down"
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {selectedCountdown && (
        <>
          <div className="modal-backdrop" onClick={() => setSelectedId(null)} />
          <CountdownDetail
            countdown={selectedCountdown}
            onClose={() => setSelectedId(null)}
            onRename={(name) => renameCountdown(selectedCountdown.id, name)}
            onTimeChange={(h, m, s) => changeTime(selectedCountdown.id, h, m, s)}
            onThemeChange={(themeId) => changeTheme(selectedCountdown.id, themeId)}
            theme={themeById(selectedCountdown.themeId)}
            t={t}
          />
        </>
      )}
    </div>
  );
}

const CountdownDetail = ({
  countdown,
  onClose,
  onRename,
  onTimeChange,
  onThemeChange,
  theme,
  t,
}: {
  countdown: Countdown;
  onClose: () => void;
  onRename: (name: string) => void;
  onTimeChange: (h: number, m: number, s: number) => void;
  onThemeChange: (themeId: string) => void;
  theme: ThemeOption;
  t: Strings;
}) => {
  const { hours, minutes, seconds } = splitTime(countdown.totalSeconds);
  const [name, setName] = useState(countdown.name);

  useEffect(() => {
    setName(countdown.name);
  }, [countdown.name]);

  const handleNameCommit = () => {
    if (name.trim().length === 0) {
      setName(countdown.name);
      return;
    }
    if (name !== countdown.name) onRename(name);
  };

  return (
    <div className="detail-sheet" role="dialog" aria-modal="true">
      <div className="detail-header">
        <button type="button" className="detail-close" onClick={onClose} aria-label="Back">
          <Icon name="back" size={22} />
        </button>
        <h2 className="detail-title">{countdown.name}</h2>
        <div style={{ width: 36 }} />
      </div>

      <div className="detail-content">
        <div className="field">
          <span className="label">{t.nameLabel}</span>
          <div className="text-input" style={{ borderColor: `${theme.foreground}55` }}>
            <input
              value={name}
              placeholder={t.nameLabel}
              onChange={(event) => setName(event.target.value)}
              onBlur={handleNameCommit}
              onKeyDown={(event) => {
                if (event.key === 'Enter') handleNameCommit();
              }}
              style={{ color: 'inherit' }}
            />
            <IconButton
              icon="check"
              color={theme.foreground}
              background={theme.muted}
              onPress={handleNameCommit}
              ariaLabel="Save name"
            />
          </div>
        </div>

        <div className="time-row">
          {[
            { label: t.hours, value: hours, range: 24 },
            { label: t.minutes, value: minutes, range: 60 },
            { label: t.seconds, value: seconds, range: 60 },
          ].map(({ label, value, range }, idx) => {
            const handleChange = (val: number) => {
              const h = idx === 0 ? val : hours;
              const m = idx === 1 ? val : minutes;
              const s = idx === 2 ? val : seconds;
              onTimeChange(h, m, s);
            };
            return (
              <div className="field" key={label}>
                <span className="label">{label}</span>
                <select
                  className="time-select"
                  value={value}
                  onChange={(event) => handleChange(Number(event.target.value))}
                  style={{ color: theme.foreground, borderColor: `${theme.foreground}55` }}
                >
                  {Array.from({ length: range }, (_, i) => (
                    <option key={`${label}-${i}`} value={i}>
                      {i.toString().padStart(2, '0')}
                    </option>
                  ))}
                </select>
              </div>
            );
          })}
        </div>

        <div className="field">
          <span className="label">{t.theme}</span>
          <div className="theme-row">
            {themes.map((option) => (
              <button
                key={option.id}
                type="button"
                className={`theme-option ${option.id === countdown.themeId ? 'active' : ''}`}
                onClick={() => onThemeChange(option.id)}
                style={{ backgroundColor: option.background, borderColor: `${option.foreground}55` }}
              >
                <span className="theme-swatch" style={{ backgroundColor: option.foreground }} />
                <span style={{ color: option.foreground, fontWeight: 700 }}>
                  {t.themes[option.id] ?? option.id}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div
          className="timer-display"
          style={{ backgroundColor: theme.background, borderColor: `${theme.foreground}55`, color: theme.foreground }}
        >
          {formatFullTime(countdown.totalSeconds)}
        </div>
      </div>
    </div>
  );
};
