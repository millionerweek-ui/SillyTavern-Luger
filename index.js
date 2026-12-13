/**
 * Luger provider extension for SillyTavern.
 *
 * Adds "Luger" to the Chat Completion source list, in the "Custom Providers" group. Under the hood it is
 * a Custom (OpenAI-compatible) connection with the Luger endpoint, model list and request fields filled in.
 * The extension only describes the connection. It never connects on its own and never stores or reads a key:
 * the user picks the provider, chooses a key and clicks Connect.
 *
 * Based on https://github.com/SillyTavern/Extension-ProviderExample (AGPL-3.0).
 */

/* global SillyTavern, toastr */

/** @typedef {import('../../../custom-providers.js').CustomProviderDefaults} CustomProviderDefaults */
/** @typedef {import('../../../custom-providers.js').ModelSetup} ModelSetup */
/** @typedef {import('../../../custom-providers.js').AuthPolicy} AuthPolicy */
/** @typedef {import('../../../custom-providers.js').CustomProviderControls} CustomProviderControls */
/** @typedef {import('../../../custom-providers.js').Registration} Registration */

// Saved connections refer to this id. It must not change after release.
const PROVIDER_ID = 'luger';
const PROVIDER_LABEL = 'Luger';

/** @type {CustomProviderDefaults} */
const CONNECTION = {
    custom_url: 'https://luger.ai/v1',
    custom_model: 'luger-v2',
    // The API ignores these two fields. Their controls are hidden below, so the values are not sent either.
    custom_exclude_body: '- n\n- logit_bias',
};

/** @type {ModelSetup} */
const MODELS = {
    // After connecting, the list is read from https://luger.ai/v1/models.
    mode: 'discover',
    // Offered before the first connection.
    suggestions: [
        { id: 'luger-v2', label: 'luger-v2 (main)' },
        { id: 'luger-v1', label: 'luger-v1 (fast, low cost)' },
        { id: 'luger-v2-pro', label: 'luger-v2-pro (strongest, no image input)' },
    ],
};

/** @type {AuthPolicy} */
const AUTH = { mode: 'bearer', required: true };

const LINKS = {
    documentationUrl: 'https://luger.ai/integrations/sillytavern',
    supportUrl: 'https://luger.ai/support',
    note: 'Create an API key at luger.ai/balance?tab=api. Keys start with lgr_.',
};

/** @type {CustomProviderControls} */
const CONTROLS = {
    // The API passes these three samplers to the model. The Custom source does not send them by itself,
    // so adjustRequest() below adds their values.
    show: ['top_k', 'min_p', 'repetition_penalty'],
    // n and logit_bias are ignored by the API. SillyTavern sends Reasoning Effort and Verbosity only to
    // model IDs it knows as OpenAI reasoning models, so those two controls would do nothing here.
    hide: ['n', 'logit_bias', 'reasoning_effort', 'verbosity'],
};

/**
 * The three sampler settings shown by CONTROLS, with the body field each one is sent as.
 * A value at `off` is the slider's neutral position and is not sent, so the model keeps its own default.
 */
const SAMPLERS = [
    { setting: 'top_k_openai', field: 'top_k', off: 0 },
    { setting: 'min_p_openai', field: 'min_p', off: 0 },
    { setting: 'repetition_penalty_openai', field: 'repetition_penalty', off: 1 },
];

const LOG_PREFIX = `[Provider: ${PROVIDER_LABEL}]`;
/** @type {Registration|null} */
let registration = null;
let warnedUnsupported = false;

/** Whether the user's Additional Parameters already set this body field. Their value wins. */
function hasBodyParameter(request, name) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`^\\s*(?:-\\s*)?["']?${escaped}["']?\\s*:`, 'm').test(String(request.custom_include_body ?? ''));
}

/**
 * Adds one field to the request's "Additional Parameters" body for this request only.
 * The user's own Additional Parameters are kept and are not changed permanently.
 */
function addBodyParameter(request, name, value) {
    const line = `${name}: ${JSON.stringify(value)}`;
    request.custom_include_body = [request.custom_include_body, line].filter(Boolean).join('\n');
}

/**
 * Sends Top K, Min P and Repetition Penalty with a request built for this provider.
 * @param {object} request The Chat Completion request SillyTavern built
 */
function adjustRequest(request) {
    const settings = SillyTavern.getContext().chatCompletionSettings;
    for (const { setting, field, off } of SAMPLERS) {
        const value = Number(settings[setting]);
        // A second definition of the same key would make the whole Additional Parameters block unreadable.
        if (!Number.isFinite(value) || value === off || hasBodyParameter(request, field)) {
            continue;
        }
        addBodyParameter(request, field, value);
    }
}

/**
 * @param {object} request The request SillyTavern built
 * @param {{customProviderId: string|null}} [context] Says which provider the request was built for
 */
function onRequestReady(request, context) {
    // Compare with the request's own provider, not with what is selected now:
    // the user can switch providers while a request is still being prepared.
    if (registration && context?.customProviderId === registration.id) {
        adjustRequest(request);
    }
}

/** Runs on "activate" and "enable". Both can fire, so registering twice must be harmless. */
export function onActivate() {
    if (registration) {
        return;
    }

    const { customProviders, eventSource, eventTypes } = SillyTavern.getContext();
    if (!customProviders || customProviders.apiVersion !== 1) {
        console.warn(`${LOG_PREFIX} This SillyTavern version does not support Custom providers (API version 1). Nothing was added.`);
        if (!warnedUnsupported) {
            warnedUnsupported = true;
            globalThis.toastr?.warning('This extension needs SillyTavern 1.20.0 or newer. Update SillyTavern, or connect through Custom (OpenAI-compatible).', 'Luger');
        }
        return;
    }

    try {
        registration = customProviders.register(PROVIDER_ID, {
            label: PROVIDER_LABEL,
            defaults: CONNECTION,
            models: MODELS,
            auth: AUTH,
            controls: CONTROLS,
            ...LINKS,
        });
    } catch (error) {
        // An invalid definition is rejected with a message that names the field.
        console.error(`${LOG_PREFIX} Could not register the provider:`, error);
        return;
    }

    eventSource.on(eventTypes.CHAT_COMPLETION_SETTINGS_READY, onRequestReady);
}

/** Runs on "disable", "delete" and "clean". Connections the user saved keep working without the extension. */
export function onDisable() {
    if (!registration) {
        return;
    }

    const { eventSource, eventTypes } = SillyTavern.getContext();
    eventSource.removeListener(eventTypes.CHAT_COMPLETION_SETTINGS_READY, onRequestReady);
    registration.unregister();
    registration = null;
}
