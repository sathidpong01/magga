"use client";

import {
  Children,
  cloneElement,
  useEffect,
  useState,
  type ComponentPropsWithoutRef,
  type ComponentType,
  type ReactElement,
  type ReactNode,
  type Ref,
} from "react";
import type { GlassButtonProps, GlassButtonSize } from "@/components/liquid-glass/glass-button";
import type { GlassActionButtonProps } from "@/components/liquid-glass/glass-action-button";
import { cn } from "@/lib/cn";

export type MaggaButtonTone = "gold" | "neutral" | "danger" | "emerald" | "clear";

const maggaFocusClass =
  "focus-visible:ring-2 focus-visible:ring-magga-gold-hover focus-visible:ring-offset-2 focus-visible:ring-offset-magga-bg";

const toneStyles: Record<MaggaButtonTone, { material: "tinted" | "clear"; className: string }> = {
  gold: {
    material: "tinted",
    className: "bg-magga-gold text-magga-bg hover:bg-magga-gold-hover",
  },
  neutral: {
    material: "tinted",
    className: "bg-magga-surface-elevated text-magga-text border border-white/15 hover:bg-[#32323a]",
  },
  danger: {
    material: "tinted",
    className: "bg-[#dc2626] text-white hover:bg-[#b91c1c]",
  },
  emerald: {
    material: "tinted",
    className: "bg-magga-emerald text-[#052e16] hover:bg-[#34d399]",
  },
  clear: {
    material: "clear",
    className: "text-magga-text",
  },
};

const sizeClasses: Record<GlassButtonSize, string> = {
  sm: "h-8 gap-1.5 px-4 text-[13px] [&_svg]:size-3.5",
  md: "h-10 gap-2 px-5 text-sm [&_svg]:size-4",
  lg: "h-12 gap-2 px-6 text-[15px] [&_svg]:size-[18px]",
  xl: "h-16 gap-2.5 px-8 text-lg [&_svg]:size-5",
};

const clearFallbackClass =
  "border border-white/15 bg-white/10 text-magga-text shadow-sm backdrop-blur-md";

let cachedGlassButton: ComponentType<GlassButtonProps> | null = null;
let glassButtonPromise: Promise<ComponentType<GlassButtonProps>> | null = null;
let cachedGlassActionButton: ComponentType<GlassActionButtonProps> | null = null;
let glassActionButtonPromise: Promise<ComponentType<GlassActionButtonProps>> | null = null;

function shouldSkipWebGLGlass(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return true;
  }
  return (
    window.matchMedia("(forced-colors: active)").matches ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function loadGlassButton(): Promise<ComponentType<GlassButtonProps>> {
  if (cachedGlassButton) return Promise.resolve(cachedGlassButton);
  if (!glassButtonPromise) {
    glassButtonPromise = import("@/components/liquid-glass/glass-button").then((m) => {
      cachedGlassButton = m.GlassButton;
      return m.GlassButton;
    });
  }
  return glassButtonPromise;
}

function loadGlassActionButton(): Promise<ComponentType<GlassActionButtonProps>> {
  if (cachedGlassActionButton) return Promise.resolve(cachedGlassActionButton);
  if (!glassActionButtonPromise) {
    glassActionButtonPromise = import("@/components/liquid-glass/glass-action-button").then((m) => {
      cachedGlassActionButton = m.GlassActionButton;
      return m.GlassActionButton;
    });
  }
  return glassActionButtonPromise;
}

function scheduleIdle(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const win = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
  };
  if (typeof win.requestIdleCallback === "function") {
    const id = win.requestIdleCallback(callback, { timeout: 1500 });
    return () => win.cancelIdleCallback?.(id);
  }
  const timer = window.setTimeout(callback, 600);
  return () => window.clearTimeout(timer);
}

export interface MaggaGlassButtonProps extends Omit<GlassButtonProps, "material"> {
  tone?: MaggaButtonTone;
  material?: GlassButtonProps["material"];
}

export function MaggaGlassButton({
  tone = "gold",
  material,
  className,
  size = "md",
  icon,
  iconPosition = "end",
  tint,
  pull,
  tempo,
  asChild = false,
  type = "button",
  children,
  onPointerEnter,
  onFocus,
  ...rest
}: MaggaGlassButtonProps) {
  const preset = toneStyles[tone];
  const resolvedMaterial = material ?? preset.material;
  const mergedClassName = cn(preset.className, maggaFocusClass, className);
  const [LoadedGlassButton, setLoadedGlassButton] = useState<ComponentType<GlassButtonProps> | null>(
    () => (shouldSkipWebGLGlass() ? null : cachedGlassButton),
  );

  useEffect(() => {
    if (LoadedGlassButton || shouldSkipWebGLGlass()) return;
    let active = true;
    const cancel = scheduleIdle(() => {
      void loadGlassButton().then((Comp) => {
        if (active && !shouldSkipWebGLGlass()) {
          setLoadedGlassButton(() => Comp);
        }
      });
    });
    return () => {
      active = false;
      cancel();
    };
  }, [LoadedGlassButton]);

  const warmGlass = () => {
    if (LoadedGlassButton || shouldSkipWebGLGlass()) return;
    void loadGlassButton().then((Comp) => {
      if (!shouldSkipWebGLGlass()) setLoadedGlassButton(() => Comp);
    });
  };

  if (LoadedGlassButton) {
    return (
      <LoadedGlassButton
        size={size}
        material={resolvedMaterial}
        icon={icon}
        iconPosition={iconPosition}
        tint={tint}
        pull={pull}
        tempo={tempo}
        asChild={asChild}
        type={type}
        className={mergedClassName}
        onPointerEnter={onPointerEnter}
        onFocus={onFocus}
        {...rest}
      >
        {children}
      </LoadedGlassButton>
    );
  }

  const childProps = asChild
    ? (Children.only(children) as ReactElement<{ className?: string; children?: ReactNode }>).props
    : null;
  const own = childProps ? `${childProps.className ?? ""} ${mergedClassName}` : mergedClassName;
  const corners = /(^|\s)!?rounded-/.test(own) ? "" : "rounded-full";
  const display = /(^|\s)hidden(\s|$)/.test(own) ? "" : "inline-flex";
  const baseClass = cn(
    display,
    "shrink-0 cursor-pointer items-center justify-center font-semibold whitespace-nowrap select-none outline-none transition-colors disabled:cursor-not-allowed disabled:opacity-40 aria-disabled:opacity-40 [&_svg]:shrink-0",
    corners,
    sizeClasses[size],
    resolvedMaterial === "clear" ? clearFallbackClass : "",
  );
  const content = (label: ReactNode) => (
    <>
      {icon && iconPosition === "start" ? icon : null}
      {label}
      {icon && iconPosition === "end" ? icon : null}
    </>
  );

  if (asChild) {
    const child = Children.only(children) as ReactElement<{ className?: string; children?: ReactNode }>;
    return cloneElement(
      child,
      {
        ...rest,
        "data-glass-host": "",
        onPointerEnter: (event: React.PointerEvent<HTMLElement>) => {
          warmGlass();
          onPointerEnter?.(event as never);
        },
        onFocus: (event: React.FocusEvent<HTMLElement>) => {
          warmGlass();
          onFocus?.(event as never);
        },
        className: cn(baseClass, child.props.className, mergedClassName),
      } as Record<string, unknown>,
      content(child.props.children),
    );
  }

  return (
    <button
      data-glass-host=""
      type={type}
      className={cn(baseClass, mergedClassName)}
      onPointerEnter={(event) => {
        warmGlass();
        onPointerEnter?.(event as never);
      }}
      onFocus={(event) => {
        warmGlass();
        onFocus?.(event as never);
      }}
      {...(rest as ComponentPropsWithoutRef<"button"> & { ref?: Ref<HTMLButtonElement> })}
    >
      {content(children)}
    </button>
  );
}

export interface MaggaGlassActionButtonProps extends Omit<GlassActionButtonProps, "material"> {
  tone?: Exclude<MaggaButtonTone, "clear">;
  material?: GlassActionButtonProps["material"];
  children: ReactNode;
}

export function MaggaGlassActionButton({
  tone = "gold",
  material,
  className,
  size = "md",
  onAction,
  pendingLabel,
  successLabel,
  errorLabel,
  onActionError,
  children,
  disabled,
  icon,
  ...rest
}: MaggaGlassActionButtonProps) {
  const preset = toneStyles[tone];
  const resolvedMaterial = material ?? preset.material;
  const mergedClassName = cn(preset.className, maggaFocusClass, className);
  const [LoadedActionButton, setLoadedActionButton] =
    useState<ComponentType<GlassActionButtonProps> | null>(() =>
      shouldSkipWebGLGlass() ? null : cachedGlassActionButton,
    );
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (LoadedActionButton || shouldSkipWebGLGlass()) return;
    let active = true;
    const cancel = scheduleIdle(() => {
      void loadGlassActionButton().then((Comp) => {
        if (active && !shouldSkipWebGLGlass()) {
          setLoadedActionButton(() => Comp);
        }
      });
    });
    return () => {
      active = false;
      cancel();
    };
  }, [LoadedActionButton]);

  if (LoadedActionButton) {
    return (
      <LoadedActionButton
        size={size}
        material={resolvedMaterial}
        onAction={onAction}
        pendingLabel={pendingLabel}
        successLabel={successLabel}
        errorLabel={errorLabel}
        onActionError={onActionError}
        disabled={disabled}
        icon={icon}
        className={mergedClassName}
        {...rest}
      >
        {children}
      </LoadedActionButton>
    );
  }

  const handleFallbackClick = async () => {
    if (disabled || pending || !onAction) return;
    setPending(true);
    try {
      await onAction();
    } catch (error) {
      onActionError?.(error);
    } finally {
      setPending(false);
    }
  };

  return (
    <button
      data-glass-host=""
      type="button"
      disabled={disabled || pending}
      onClick={() => void handleFallbackClick()}
      className={cn(
        "inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full font-semibold whitespace-nowrap select-none outline-none transition-colors disabled:cursor-not-allowed disabled:opacity-40 [&_svg]:shrink-0",
        sizeClasses[size],
        mergedClassName,
      )}
    >
      {icon}
      {pending && pendingLabel ? pendingLabel : children}
    </button>
  );
}
