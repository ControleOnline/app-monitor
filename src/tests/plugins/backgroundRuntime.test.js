const {describe, expect, it} = global;

const withBackgroundRuntime = require('../../../withBackgroundRuntime');

const {
  ensureBootReceiver,
  ensurePermission,
} = withBackgroundRuntime.__private__;

describe('withBackgroundRuntime helpers', () => {
  it('adds the boot receiver once with boot and package replacement hooks', () => {
    const application = {};

    ensureBootReceiver(application);
    ensureBootReceiver(application);

    expect(application.receiver).toHaveLength(1);
    expect(application.receiver[0].$['android:name']).toBe(
      '.background.BackgroundRuntimeBootReceiver',
    );
    expect(application.receiver[0].$['android:enabled']).toBe('true');
    expect(application.receiver[0].$['android:exported']).toBe('true');
    expect(application.receiver[0]['intent-filter'][0].action).toEqual([
      {
        $: {'android:name': 'android.intent.action.BOOT_COMPLETED'},
      },
      {
        $: {'android:name': 'android.intent.action.MY_PACKAGE_REPLACED'},
      },
    ]);
  });

  it('adds the boot permission once', () => {
    const manifest = {manifest: {}};

    ensurePermission(manifest, 'android.permission.RECEIVE_BOOT_COMPLETED');
    ensurePermission(manifest, 'android.permission.RECEIVE_BOOT_COMPLETED');

    expect(manifest.manifest['uses-permission']).toHaveLength(1);
    expect(manifest.manifest['uses-permission'][0].$['android:name']).toBe(
      'android.permission.RECEIVE_BOOT_COMPLETED',
    );
  });
});

// Firebase realtime inbox (ported from app-community#2339 / #2393): the Android runtime also reads
// the Realtime Database inbox, with or without a socketUrl.
describe('background runtime Firebase inbox', () => {
  const fs = require('fs');
  const path = require('path');
  const root = path.resolve(__dirname, '../../..');
  const read = file => fs.readFileSync(path.join(root, file), 'utf8');
  const TEMPLATES = 'plugins/background-runtime/templates';
  const service = read(`${TEMPLATES}/BackgroundRuntimeService.kt.template`);
  const realtime = read(`${TEMPLATES}/BackgroundRuntimeFirebaseRealtime.kt.template`);
  const wake = read(`${TEMPLATES}/BackgroundRuntimePrintWakeService.kt.template`);
  const {
    ensureFirebaseMessagingDependency,
    ensurePrintWakeService,
    firebaseMessagingValues,
  } = withBackgroundRuntime.__private__;

  it('adds the messaging, auth and database libraries once', () => {
    const gradle = ensureFirebaseMessagingDependency(
      ensureFirebaseMessagingDependency('dependencies {\n}\n'),
    );
    for (const artifact of ['firebase-messaging', 'firebase-auth', 'firebase-database']) {
      expect(gradle.split(`com.google.firebase:${artifact}:`)).toHaveLength(2);
    }
  });

  it('writes only safe public values and stays off without them', () => {
    expect(firebaseMessagingValues({})).toEqual({
      __FIREBASE_MESSAGING_API_KEY__: '',
      __FIREBASE_MESSAGING_APP_ID__: '',
      __FIREBASE_MESSAGING_PROJECT_ID__: 'controleonline-messaging',
    });
    expect(
      firebaseMessagingValues({EXPO_PUBLIC_FIREBASE_MESSAGING_API_KEY: 'ab"$\\c'})
        .__FIREBASE_MESSAGING_API_KEY__,
    ).toBe('abc');
    expect(realtime).toContain('if (MESSAGING_API_KEY.isEmpty() || MESSAGING_APP_ID.isEmpty()) {');
  });

  it('copies the Firebase templates into the app package', () => {
    const js = read('withBackgroundRuntime.js');
    expect(js).toContain("readTemplate('BackgroundRuntimeFirebaseRealtime.kt.template', packageName)");
    expect(js).toContain("readTemplate('BackgroundRuntimePrintWakeService.kt.template', packageName)");
  });

  it('declares the print wake-up service once', () => {
    const application = {};
    ensurePrintWakeService(application);
    ensurePrintWakeService(application);
    expect(application.service).toHaveLength(1);
    expect(application.service[0].$['android:name']).toBe('.background.BackgroundRuntimePrintWakeService');
    expect(wake).toContain('const val PRINT_SPOOL_TYPE = "print-spool"');
    expect(wake).toContain('BackgroundRuntimeService.start(applicationContext, pollSpoolsNow = true)');
    expect(service).toContain('intent.putExtra(EXTRA_POLL_SPOOLS_NOW, true)');
  });

  it('handles inbox items with the socket rules, dedupes and removes them', () => {
    expect(service).toContain('messageDeduper.seen(normalizedPayload) && firebaseRealtime.isListening');
    expect(service).toContain('::handleRealtimeInboxPayload');
    expect(service).toContain('firebaseRealtime.release()');
    expect(realtime).toContain('snapshot.ref.removeValue()');
    expect(realtime).toContain('isStaleInboxItem(createdAt, serverNow)');
  });

  it('runs Firebase-only when the registration has no socketUrl', () => {
    // The socket needs a socketUrl; the Firebase inbox only needs the API, token and device.
    const socketCapable = service.slice(service.indexOf('fun isSocketCapable'), service.indexOf('fun isRealtimeCapable'));
    expect(socketCapable).toContain('socketUrl.isNotEmpty()');
    const realtimeCapable = service.slice(service.indexOf('fun isRealtimeCapable'), service.indexOf('fun isPrintCapable'));
    expect(realtimeCapable).not.toContain('socketUrl');
    expect(realtimeCapable).toContain('apiBaseUrl.isNotEmpty()');
    const sync = service.slice(service.indexOf('private fun syncFirebaseRealtime'), service.indexOf('private fun syncSocketConnection'));
    expect(sync).toContain('selectRealtimeOwnerRegistrationCandidate(activeRegistrations.values)');
    expect(sync).toContain('firebaseRealtime.stop()');
    expect(service).toContain('      syncSocketConnection()\n      syncFirebaseRealtime()');
  });

  it('degrades with a log instead of crashing when Firebase is not available', () => {
    expect(realtime).toContain('Firebase realtime disabled');
    expect(realtime).toContain('Firebase realtime session failed');
    expect(service).toContain('runCatching { firebaseRealtime.sync(owner) }');
  });
});
