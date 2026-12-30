const {
  withAndroidManifest,
  withAppBuildGradle,
  withDangerousMod,
} = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

const TEMPLATE_DIR = path.join(
  __dirname,
  'plugins',
  'background-runtime',
  'templates',
);

const FOREGROUND_SERVICE_PERMISSION =
  'android.permission.FOREGROUND_SERVICE_DATA_SYNC';
const RECEIVE_BOOT_COMPLETED_PERMISSION =
  'android.permission.RECEIVE_BOOT_COMPLETED';
const BACKGROUND_SERVICE_NAME = '.background.BackgroundRuntimeService';
const BACKGROUND_BOOT_RECEIVER_NAME =
  '.background.BackgroundRuntimeBootReceiver';
const PRINT_WAKE_SERVICE_NAME = '.background.BackgroundRuntimePrintWakeService';
const FIREBASE_MESSAGING_EVENT = 'com.google.firebase.MESSAGING_EVENT';
// expo-notifications keeps firebase-messaging as `implementation`; the wake-up service needs it too.
const FIREBASE_MESSAGING_DEPENDENCY =
  'implementation("com.google.firebase:firebase-messaging:24.0.1")';

// Realtime Database inbox (app-community#2393); versions of the same BoM (33.2.0) as messaging 24.0.1.
const FIREBASE_REALTIME_DEPENDENCIES = [
  'implementation("com.google.firebase:firebase-auth:23.0.0")',
  'implementation("com.google.firebase:firebase-database:21.0.0")',
];

const ensureFirebaseMessagingDependency = contents =>
  [FIREBASE_MESSAGING_DEPENDENCY, ...FIREBASE_REALTIME_DEPENDENCIES].reduce(
    (result, dependency) => {
      const artifact = dependency.match(/com\.google\.firebase:[a-z-]+/)[0];
      if (result.includes(artifact)) {
        return result;
      }
      return result.replace(
        /^dependencies\s*\{\s*\n/m,
        match => `${match}    ${dependency}\n`,
      );
    },
    contents,
  );

const ensureFileContents = (filePath, contents) => {
  fs.mkdirSync(path.dirname(filePath), {recursive: true});

  const currentContents = fs.existsSync(filePath)
    ? fs.readFileSync(filePath, 'utf8')
    : null;

  if (currentContents !== contents) {
    fs.writeFileSync(filePath, contents);
  }
};

// Public Firebase identifiers of the messaging project; anything that could leave a Kotlin string is dropped.
const firebaseMessagingValues = (env = process.env) => {
  const clean = value => String(value || '').replace(/[^A-Za-z0-9_:.-]/g, '');
  return {
    __FIREBASE_MESSAGING_API_KEY__: clean(env.EXPO_PUBLIC_FIREBASE_MESSAGING_API_KEY),
    __FIREBASE_MESSAGING_APP_ID__: clean(env.EXPO_PUBLIC_FIREBASE_MESSAGING_APP_ID),
    __FIREBASE_MESSAGING_PROJECT_ID__:
      clean(env.EXPO_PUBLIC_FIREBASE_MESSAGING_PROJECT_ID) || 'controleonline-messaging',
  };
};

const readTemplate = (templateName, packageName) =>
  Object.entries(firebaseMessagingValues()).reduce(
    (contents, [placeholder, value]) => contents.split(placeholder).join(value),
    fs
      .readFileSync(path.join(TEMPLATE_DIR, templateName), 'utf8')
      .replace(/__PACKAGE__/g, packageName),
  );

const ensurePermission = (manifest, permissionName) => {
  manifest.manifest['uses-permission'] = manifest.manifest['uses-permission'] || [];

  const alreadyPresent = manifest.manifest['uses-permission'].some(
    item => item?.$?.['android:name'] === permissionName,
  );

  if (!alreadyPresent) {
    manifest.manifest['uses-permission'].push({
      $: {'android:name': permissionName},
    });
  }
};

const ensureService = application => {
  application.service = application.service || [];

  const alreadyPresent = application.service.some(
    item => item?.$?.['android:name'] === BACKGROUND_SERVICE_NAME,
  );

  if (!alreadyPresent) {
    application.service.push({
      $: {
        'android:name': BACKGROUND_SERVICE_NAME,
        'android:enabled': 'true',
        'android:exported': 'false',
        'android:foregroundServiceType': 'dataSync',
        'android:process': ':backgroundRuntime',
        'android:stopWithTask': 'false',
      },
    });
  }
};

const ensureBootReceiver = application => {
  application.receiver = application.receiver || [];

  let receiver = application.receiver.find(
    item => item?.$?.['android:name'] === BACKGROUND_BOOT_RECEIVER_NAME,
  );

  if (!receiver) {
    receiver = {
      $: {
        'android:name': BACKGROUND_BOOT_RECEIVER_NAME,
        'android:enabled': 'true',
        'android:exported': 'true',
      },
      'intent-filter': [],
    };
    application.receiver.push(receiver);
  }

  receiver.$ = {
    ...(receiver.$ || {}),
    'android:name': BACKGROUND_BOOT_RECEIVER_NAME,
    'android:enabled': 'true',
    'android:exported': 'true',
  };

  const currentFilter = receiver['intent-filter']?.[0] || {};
  const currentActions = Array.isArray(currentFilter.action)
    ? currentFilter.action
    : [];
  const actionNames = new Set(
    currentActions
      .map(item => item?.$?.['android:name'])
      .filter(Boolean),
  );

  actionNames.add('android.intent.action.BOOT_COMPLETED');
  actionNames.add('android.intent.action.MY_PACKAGE_REPLACED');

  receiver['intent-filter'] = [
    {
      ...currentFilter,
      action: Array.from(actionNames).map(actionName => ({
        $: {'android:name': actionName},
      })),
    },
  ];
};

// Firebase wake-up for printing (app-community#2339). Priority 0 beats expo-notifications (-1),
// and the service hands every other message back to expo-notifications.
const ensurePrintWakeService = application => {
  application.service = application.service || [];
  const existing = application.service.find(
    item => item?.$?.['android:name'] === PRINT_WAKE_SERVICE_NAME,
  );
  const service = existing || {};
  service.$ = {
    'android:name': PRINT_WAKE_SERVICE_NAME,
    'android:exported': 'false',
  };
  service['intent-filter'] = [
    {
      $: {'android:priority': '0'},
      action: [{$: {'android:name': FIREBASE_MESSAGING_EVENT}}],
    },
  ];
  if (!existing) {
    application.service.push(service);
  }
};

const patchMainApplication = (filePath, packageName) => {
  if (!fs.existsSync(filePath)) {
    return;
  }

  let contents = fs.readFileSync(filePath, 'utf8');
  const importLine = `import ${packageName}.background.BackgroundRuntimePackage`;

  if (!contents.includes(importLine)) {
    contents = contents.replace(
      /^package\s+[^\n]+\n/m,
      match => `${match}\n${importLine}\n`,
    );
  }

  if (!contents.includes('add(BackgroundRuntimePackage())')) {
    contents = contents.replace(
      /(PackageList\(this\)\.packages\.apply\s*\{\n)/,
      `$1              add(BackgroundRuntimePackage())\n`,
    );
  }

  fs.writeFileSync(filePath, contents);
};

module.exports = function withBackgroundRuntime(config) {
  const packageName = config?.android?.package;

  if (!packageName) {
    return config;
  }

  config = withAndroidManifest(config, currentConfig => {
    const manifest = currentConfig.modResults;
    const application = manifest.manifest.application?.[0];

    if (!application) {
      return currentConfig;
    }

    ensurePermission(manifest, FOREGROUND_SERVICE_PERMISSION);
    ensurePermission(manifest, RECEIVE_BOOT_COMPLETED_PERMISSION);
    ensureService(application);
    ensureBootReceiver(application);
    ensurePrintWakeService(application);

    return currentConfig;
  });

  config = withAppBuildGradle(config, currentConfig => {
    currentConfig.modResults.contents = ensureFirebaseMessagingDependency(
      currentConfig.modResults.contents,
    );
    return currentConfig;
  });

  config = withDangerousMod(config, [
    'android',
    async currentConfig => {
      const androidRoot = currentConfig.modRequest.platformProjectRoot;
      const javaRoot = path.join(androidRoot, 'app', 'src', 'main', 'java');
      const packagePath = packageName.split('.');
      const backgroundRoot = path.join(javaRoot, ...packagePath, 'background');

      ensureFileContents(
        path.join(backgroundRoot, 'BackgroundRuntimePackage.kt'),
        readTemplate('BackgroundRuntimePackage.kt.template', packageName),
      );
      ensureFileContents(
        path.join(backgroundRoot, 'BackgroundRuntimeModule.kt'),
        readTemplate('BackgroundRuntimeModule.kt.template', packageName),
      );
      ensureFileContents(
        path.join(backgroundRoot, 'BackgroundRuntimeService.kt'),
        readTemplate('BackgroundRuntimeService.kt.template', packageName),
      );
      ensureFileContents(
        path.join(backgroundRoot, 'BackgroundRuntimeFirebaseRealtime.kt'),
        readTemplate('BackgroundRuntimeFirebaseRealtime.kt.template', packageName),
      );
      ensureFileContents(
        path.join(backgroundRoot, 'BackgroundRuntimeBootReceiver.kt'),
        readTemplate('BackgroundRuntimeBootReceiver.kt.template', packageName),
      );
      ensureFileContents(
        path.join(backgroundRoot, 'BackgroundRuntimePrintWakeService.kt'),
        readTemplate('BackgroundRuntimePrintWakeService.kt.template', packageName),
      );

      patchMainApplication(
        path.join(javaRoot, ...packagePath, 'MainApplication.kt'),
        packageName,
      );

      return currentConfig;
    },
  ]);

  return config;
};

module.exports.__private__ = {
  ensureBootReceiver,
  ensureFirebaseMessagingDependency,
  ensurePermission,
  ensurePrintWakeService,
  ensureService,
  firebaseMessagingValues,
};
