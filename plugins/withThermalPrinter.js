const fs = require('fs');
const path = require('path');
const {
  withAndroidManifest,
  withMainApplication,
  withDangerousMod,
} = require('@expo/config-plugins');

const MODULE_KT = `package com.pagefresh.pos.thermal

import android.annotation.SuppressLint
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothSocket
import android.util.Base64
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.IOException
import java.util.UUID
import java.util.concurrent.Executors

class ThermalPrinterModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  private val executor = Executors.newSingleThreadExecutor()
  private val sppUuid: UUID = UUID.fromString("00001101-0000-1000-8000-00805F9B34FB")

  override fun getName(): String = "ThermalPrinter"

  @SuppressLint("MissingPermission")
  @ReactMethod
  fun getPairedDevices(promise: Promise) {
    try {
      val adapter = BluetoothAdapter.getDefaultAdapter()
      if (adapter == null) {
        promise.reject("BT_UNAVAILABLE", "Perangkat ini tidak mendukung Bluetooth.")
        return
      }
      if (!adapter.isEnabled) {
        promise.reject("BT_DISABLED", "Bluetooth belum aktif. Aktifkan Bluetooth terlebih dahulu.")
        return
      }
      val list = Arguments.createArray()
      val bonded: Set<BluetoothDevice> = adapter.bondedDevices ?: emptySet()
      for (device in bonded) {
        val map = Arguments.createMap()
        map.putString("name", device.name ?: "Printer Bluetooth")
        map.putString("address", device.address)
        list.pushMap(map)
      }
      promise.resolve(list)
    } catch (e: SecurityException) {
      promise.reject("BT_PERMISSION", "Izin Bluetooth belum diberikan: \${e.message}")
    } catch (e: Exception) {
      promise.reject("BT_ERROR", e.message ?: "Gagal membaca perangkat Bluetooth.")
    }
  }

  @SuppressLint("MissingPermission")
  @ReactMethod
  fun printBase64(address: String, base64Data: String, promise: Promise) {
    executor.execute {
      var socket: BluetoothSocket? = null
      try {
        val adapter = BluetoothAdapter.getDefaultAdapter()
        if (adapter == null || !adapter.isEnabled) {
          promise.reject("BT_DISABLED", "Bluetooth tidak aktif atau tidak tersedia.")
          return@execute
        }
        val device = adapter.getRemoteDevice(address)
        if (adapter.isDiscovering) {
          adapter.cancelDiscovery()
        }
        socket = device.createRfcommSocketToServiceRecord(sppUuid)
        socket.connect()
        val bytes = Base64.decode(base64Data, Base64.DEFAULT)
        val out = socket.outputStream
        val chunkSize = 256
        var offset = 0
        while (offset < bytes.size) {
          val count = minOf(chunkSize, bytes.size - offset)
          out.write(bytes, offset, count)
          out.flush()
          offset += count
          Thread.sleep(15)
        }
        Thread.sleep(120)
        promise.resolve(true)
      } catch (e: SecurityException) {
        promise.reject("BT_PERMISSION", "Izin Bluetooth belum diberikan: \${e.message}")
      } catch (e: IOException) {
        promise.reject("BT_PRINT_IO", "Gagal mencetak ke printer: \${e.message}")
      } catch (e: Exception) {
        promise.reject("BT_PRINT_ERROR", e.message ?: "Kesalahan saat mencetak.")
      } finally {
        try {
          socket?.close()
        } catch (_: Exception) {
        }
      }
    }
  }
}
`;

const PACKAGE_KT = `package com.pagefresh.pos.thermal

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager

class ThermalPrinterPackage : ReactPackage {
  override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> =
    listOf(ThermalPrinterModule(reactContext))

  override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> =
    emptyList()
}
`;

function ensurePermission(manifest, name, maxSdkVersion, usesPermissionFlags) {
  manifest['uses-permission'] = manifest['uses-permission'] || [];
  const exists = manifest['uses-permission'].some((p) => p.$ && p.$['android:name'] === name);
  if (!exists) {
    const attrs = { 'android:name': name };
    if (maxSdkVersion) attrs['android:maxSdkVersion'] = String(maxSdkVersion);
    if (usesPermissionFlags) attrs['android:usesPermissionFlags'] = usesPermissionFlags;
    manifest['uses-permission'].push({ $: attrs });
  }
}

module.exports = function withThermalPrinter(config) {
  config = withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults.manifest;
    ensurePermission(manifest, 'android.permission.BLUETOOTH', 30);
    ensurePermission(manifest, 'android.permission.BLUETOOTH_ADMIN', 30);
    ensurePermission(manifest, 'android.permission.BLUETOOTH_CONNECT');
    ensurePermission(manifest, 'android.permission.BLUETOOTH_SCAN', undefined, 'neverForLocation');
    return cfg;
  });

  config = withDangerousMod(config, [
    'android',
    async (cfg) => {
      const targetDir = path.join(
        cfg.modRequest.platformProjectRoot,
        'app',
        'src',
        'main',
        'java',
        'com',
        'pagefresh',
        'pos',
        'thermal'
      );
      fs.mkdirSync(targetDir, { recursive: true });
      fs.writeFileSync(path.join(targetDir, 'ThermalPrinterModule.kt'), MODULE_KT, 'utf8');
      fs.writeFileSync(path.join(targetDir, 'ThermalPrinterPackage.kt'), PACKAGE_KT, 'utf8');
      return cfg;
    },
  ]);

  config = withMainApplication(config, (cfg) => {
    let contents = cfg.modResults.contents;
    if (!contents.includes('com.pagefresh.pos.thermal.ThermalPrinterPackage')) {
      contents = contents.replace(
        /^(package\s+[^\n]+)/m,
        '$1\n\nimport com.pagefresh.pos.thermal.ThermalPrinterPackage'
      );
    }
    if (!contents.includes('add(ThermalPrinterPackage())')) {
      if (contents.includes('// add(MyReactNativePackage())')) {
        contents = contents.replace(
          '// add(MyReactNativePackage())',
          'add(ThermalPrinterPackage())'
        );
      } else {
        contents = contents.replace(
          /(PackageList\(this\)\.packages\.apply\s*\{)/,
          '$1\n              add(ThermalPrinterPackage())'
        );
      }
    }
    cfg.modResults.contents = contents;
    return cfg;
  });

  return config;
};
