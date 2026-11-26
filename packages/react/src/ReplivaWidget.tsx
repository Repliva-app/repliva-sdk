import {
  getRepliva,
  loadRepliva,
  type ReplivaOptions,
  type ReplivaUser,
} from "@repliva/widget";
import { useEffect, useRef } from "react";
import { bindStore } from "./store";

export interface ReplivaWidgetProps extends Omit<ReplivaOptions, "key"> {
  /** The widget key, `wc_…`, from Repliva → Channels → Web chat. */
  widgetKey: string;
}

const userKey = (user?: ReplivaUser | null) =>
  user
    ? JSON.stringify([user.id, user.hash, user.name, user.email, user.phone])
    : null;

const withoutUndefined = <T extends object>(value: T): T =>
  Object.fromEntries(
    Object.entries(value).filter(([, v]) => v !== undefined),
  ) as T;

/**
 * Adds the Repliva chat widget to the page. Render it once, e.g. in your root
 * layout; it renders nothing itself. Changing `user` signs the visitor in or
 * out, and `attributes`, `lang` and `open` are applied as they change.
 * Changing `widgetKey`, `baseUrl`, `mode` or `hideLauncher` restarts it.
 */
export function ReplivaWidget(props: ReplivaWidgetProps): null {
  const { widgetKey, baseUrl, mode, hideLauncher, lang, open } = props;
  const latest = useRef(props);
  /** What the running widget was last given, so only changes are sent. */
  const applied = useRef<{
    user: string | null;
    attributes: string;
    lang?: string;
    open?: boolean;
  } | null>(null);

  useEffect(() => {
    latest.current = props;
  });

  useEffect(() => {
    const { user, attributes, lang, open } = latest.current;
    const api = getRepliva();
    const unbind = bindStore(api);
    applied.current = {
      user: userKey(user),
      attributes: JSON.stringify(attributes ?? {}),
      lang,
      open,
    };
    loadRepliva(
      withoutUndefined({
        key: widgetKey,
        baseUrl,
        mode,
        hideLauncher,
        lang,
        open,
        user: user ?? undefined,
        attributes,
      }),
    ).catch((error: unknown) => console.error(error));
    return () => {
      unbind();
      api.destroy();
      applied.current = null;
    };
  }, [widgetKey, baseUrl, mode, hideLauncher]);

  const currentUser = userKey(props.user);
  useEffect(() => {
    const was = applied.current;
    if (!was || was.user === currentUser) return;
    was.user = currentUser;
    const { user } = latest.current;
    if (user) getRepliva().identify(user);
    else getRepliva().logout();
  }, [currentUser]);

  const currentAttributes = JSON.stringify(props.attributes ?? {});
  useEffect(() => {
    const was = applied.current;
    if (!was || was.attributes === currentAttributes) return;
    was.attributes = currentAttributes;
    getRepliva().setAttributes(latest.current.attributes ?? {});
  }, [currentAttributes]);

  useEffect(() => {
    const was = applied.current;
    if (!was || was.lang === lang) return;
    was.lang = lang;
    getRepliva().setLanguage(lang);
  }, [lang]);

  useEffect(() => {
    const was = applied.current;
    if (!was || was.open === open) return;
    was.open = open;
    if (open === true) getRepliva().open();
    else if (open === false) getRepliva().close();
  }, [open]);

  return null;
}
