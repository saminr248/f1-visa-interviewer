import { datadogRum } from "@datadog/browser-rum";
import { initBotId } from "botid/client/core";

datadogRum.init({
  applicationId: process.env.NEXT_PUBLIC_DATADOG_APPLICATION_ID!,
  clientToken: process.env.NEXT_PUBLIC_DATADOG_CLIENT_TOKEN!,
  site: "us3.datadoghq.com",
  service: "visa-interviewer",
  env: process.env.NODE_ENV,
  version: "1.0.0",
  sessionSampleRate: 100,
  sessionReplaySampleRate: 20,
  trackResources: true,
  trackUserInteractions: true,
  trackLongTasks: true,
});

initBotId({
  protect: [
    {
      path: "/api/chat",
      method: "POST",
    },
  ],
});
