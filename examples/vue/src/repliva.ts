import { getRepliva, loadRepliva, type ReplivaOptions } from "@repliva/widget";
import { onBeforeUnmount, onMounted, ref } from "vue";

/**
 * A composable: starts the Repliva widget while the calling component is mounted, and
 * keeps `ready`, `isOpen` and `unread` in step with its events.
 */
export function startRepliva(options: ReplivaOptions) {
  const repliva = getRepliva();
  const ready = ref(false);
  const isOpen = ref(false);
  const unread = ref(0);
  const offs: Array<() => void> = [];

  onMounted(() => {
    offs.push(
      repliva.on("ready", () => {
        ready.value = true;
      }),
      repliva.on("open", () => {
        isOpen.value = true;
      }),
      repliva.on("close", () => {
        isOpen.value = false;
      }),
      repliva.on("unread", (count) => {
        unread.value = count;
      }),
    );
    loadRepliva(options).catch((error: unknown) => console.error(error));
  });

  onBeforeUnmount(() => {
    for (const off of offs) off();
    repliva.destroy();
  });

  return { ready, isOpen, unread, repliva };
}
