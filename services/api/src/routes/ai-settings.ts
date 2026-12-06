import { Hono } from "hono";
import type { AuthEnv } from "../middleware/auth.js";
import { aiSettingsProviderRoutes } from "./ai-settings-providers.js";
import { aiSettingsConfigRoutes } from "./ai-settings-config.js";

export const aiSettingsRoutes = new Hono<AuthEnv>({ strict: false });

aiSettingsRoutes.route("/", aiSettingsProviderRoutes);
aiSettingsRoutes.route("/", aiSettingsConfigRoutes);