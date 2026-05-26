import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "br.com.agendadortarefas.app",
  appName: "Agendador de Tarefas",
  webDir: "dist/mobile/browser",
  server: {
    androidScheme: "https",
    cleartext: true
  }
};

export default config;
