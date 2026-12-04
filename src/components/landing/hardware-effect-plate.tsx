"use client";

import { useEffect, useState } from "react";

import {
  createInitialFilterMap,
  EffectLayer,
  EffectPanel,
  RECOMMENDED_SETTINGS,
  type EffectSettings,
  type FilterMode,
} from "@/components/effect";

export type PartialFilterSettings = Partial<Omit<EffectSettings, "filter">>;

export interface HardwareEffectPlateProps {
  src: string;
  width: number;
  height: number;
  alt: string;
  objectPosition: string;
  label: string;
  eager?: boolean;
  defaultFilter?: FilterMode;
  initialSettings?: PartialFilterSettings;
  lightSettings?: PartialFilterSettings;
  darkSettings?: PartialFilterSettings;
  phaseOffset?: number;
}

function buildFilterMap(
  defaultFilter: FilterMode,
  patch?: PartialFilterSettings,
): Record<FilterMode, EffectSettings> {
  const base = createInitialFilterMap();
  if (patch) {
    base[defaultFilter] = { ...base[defaultFilter], ...patch, filter: defaultFilter };
  }
  return base;
}

export function HardwareEffectPlate({
  src,
  width,
  height,
  alt,
  objectPosition,
  label,
  eager = false,
  defaultFilter = "ascii",
  initialSettings,
  lightSettings,
  darkSettings,
  phaseOffset = 0,
}: HardwareEffectPlateProps) {
  const [isDark, setIsDark] = useState(false);
  const [userEdited, setUserEdited] = useState(false);
  const [activeFilter, setActiveFilter] = useState<FilterMode>(defaultFilter);
  const [byFilter, setByFilter] = useState<Record<FilterMode, EffectSettings>>(() =>
    buildFilterMap(defaultFilter, lightSettings ?? initialSettings),
  );

  useEffect(() => {
    const syncTheme = () => {
      setIsDark(document.documentElement.classList.contains("dark"));
    };
    syncTheme();
    const mo = new MutationObserver(syncTheme);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);

  const themePatch = isDark
    ? (darkSettings ?? initialSettings)
    : (lightSettings ?? initialSettings);
  const activeMap = userEdited ? byFilter : buildFilterMap(defaultFilter, themePatch);
  const settings = activeMap[activeFilter];

  const handleChange = (patch: Partial<EffectSettings>) => {
    setUserEdited(true);
    setByFilter((prev) => {
      const base = userEdited ? prev : buildFilterMap(defaultFilter, themePatch);
      return {
        ...base,
        [activeFilter]: { ...base[activeFilter], ...patch, filter: activeFilter },
      };
    });
  };

  const handleFilterChange = (next: FilterMode) => {
    setUserEdited(true);
    setByFilter((prev) => (userEdited ? prev : buildFilterMap(defaultFilter, themePatch)));
    setActiveFilter(next);
  };

  const handleReset = () => {
    setUserEdited(true);
    setByFilter((prev) => {
      const base = userEdited ? prev : buildFilterMap(defaultFilter, themePatch);
      return {
        ...base,
        [activeFilter]: { ...RECOMMENDED_SETTINGS[activeFilter] },
      };
    });
  };

  return (
    <div className="v-hw-media">
      <figure className="v-hw-figure">
        <EffectLayer
          settings={settings}
          objectPosition={objectPosition}
          phaseOffset={phaseOffset}
          className="v-hw-effect"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            width={width}
            height={height}
            alt={alt}
            className="v-hw-img"
            style={{ objectPosition }}
            loading={eager ? "eager" : "lazy"}
          />
        </EffectLayer>
      </figure>

      {process.env.NODE_ENV === "development" && (
        <EffectPanel
          settings={settings}
          onChange={handleChange}
          onFilterChange={handleFilterChange}
          onReset={handleReset}
          originalPreviewSrc={src}
          originalObjectPosition={objectPosition}
          ariaLabel={`${label} 效果控制面板`}
        />
      )}
    </div>
  );
}
