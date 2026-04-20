import { getModel, type Model } from "@mariozechner/pi-ai";

export interface ModelMatch {
    provider: string;
    id: string;
}

export async function resolveModelFromList(
    ctx: { modelRegistry: any; model?: Model },
    preferred: ModelMatch[],
    override?: string
): Promise<{ model: Model; apiKey: string; headers?: Record<string, string> }> {
    // 1. Try explicit override (e.g. from UI or specific config field)
    if (override) {
        const [provider, id] = override.includes("/") ? override.split("/") : ["", override];
        const model = ctx.modelRegistry.find(provider, id) || getModel(provider, id);
        if (model) {
            const auth = await ctx.modelRegistry.getApiKeyAndHeaders(model);
            if (auth.ok && auth.apiKey) return { model, apiKey: auth.apiKey, headers: auth.headers };
        }
    }

    // 2. Try the preference chain
    for (const match of preferred) {
        const model = getModel(match.provider, match.id) || ctx.modelRegistry.find(match.provider, match.id);
        if (!model) continue;
        const auth = await ctx.modelRegistry.getApiKeyAndHeaders(model);
        if (auth.ok && auth.apiKey) return { model, apiKey: auth.apiKey, headers: auth.headers };
    }

    // 3. Last resort: use the current active agent model
    if (ctx.model) {
        const auth = await ctx.modelRegistry.getApiKeyAndHeaders(ctx.model);
        if (auth.ok && auth.apiKey) return { model: ctx.model, apiKey: auth.apiKey, headers: auth.headers };
    }

    throw new Error("No suitable model found for internal task. Please check your configuration or provide an API key.");
}
