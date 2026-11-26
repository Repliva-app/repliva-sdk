<script lang="ts">
import { defineComponent } from "vue";
import { startRepliva } from "./repliva";

export default defineComponent({
  setup() {
    const { ready, isOpen, unread, repliva } = startRepliva({
      key: import.meta.env.VITE_REPLIVA_WIDGET_KEY ?? "",
      attributes: { source: "vue-example" },
    });
    return { ready, isOpen, unread, toggle: () => repliva.toggle() };
  },
});
</script>

<template>
  <main style="font-family: system-ui; padding: 32px">
    <h1>Repliva + Vue</h1>
    <p>{{ ready ? "Widget ready" : "Loading the widget…" }} · {{ unread }} unread</p>
    <button type="button" :disabled="!ready" @click="toggle">
      {{ isOpen ? "Close chat" : "Open chat" }}
    </button>
  </main>
</template>
