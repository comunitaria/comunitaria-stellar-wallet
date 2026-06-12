import { Injectable } from '@angular/core';

/**
 * Cifra/descifra el secreto Stellar del monedero con la contraseña del usuario.
 *
 * Esquema "keystore": la clave privada es aleatoria (máxima entropía) y nunca
 * sale en claro del dispositivo. Se cifra con AES-GCM usando una clave derivada
 * de la contraseña con PBKDF2 (SHA-256). El blob resultante se guarda en el
 * servidor y, al entrar desde cualquier dispositivo, se descarga y se descifra
 * con la misma contraseña → se recupera EXACTAMENTE la misma wallet.
 *
 * El servidor solo almacena el blob cifrado: no puede leer la clave privada.
 */
@Injectable({
  providedIn: 'root'
})
export class KeystoreService {

  private enc = new TextEncoder();
  private dec = new TextDecoder();
  private readonly ITERACIONES = 150000;

  //----------------------------------------------------------------------------

  private aBase64(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    let binario = '';
    for (let i = 0; i < bytes.length; i++) {
      binario += String.fromCharCode(bytes[i]);
    }
    return btoa(binario);
  }

  private deBase64(b64: string): Uint8Array {
    const binario = atob(b64);
    const bytes = new Uint8Array(binario.length);
    for (let i = 0; i < binario.length; i++) {
      bytes[i] = binario.charCodeAt(i);
    }
    return bytes;
  }

  private async derivaClave(password: string, salt: Uint8Array): Promise<CryptoKey> {
    const base = await crypto.subtle.importKey(
      'raw',
      this.enc.encode(password),
      'PBKDF2',
      false,
      ['deriveKey']
    );
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt, iterations: this.ITERACIONES, hash: 'SHA-256' },
      base,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  //----------------------------------------------------------------------------

  /** Cifra el secreto y devuelve el blob (string JSON) a guardar en el servidor. */
  async cifrar(secreto: string, password: string, publica: string = ''): Promise<string> {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const clave = await this.derivaClave(password, salt);
    const cifrado = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      clave,
      this.enc.encode(secreto)
    );
    return JSON.stringify({
      v: 1,
      kdf: 'PBKDF2',
      hash: 'SHA-256',
      iter: this.ITERACIONES,
      salt: this.aBase64(salt.buffer),
      iv: this.aBase64(iv.buffer),
      ct: this.aBase64(cifrado),
      pub: publica
    });
  }

  /** Descifra el blob con la contraseña y devuelve el secreto Stellar. */
  async descifrar(blob: string, password: string): Promise<string> {
    const o = JSON.parse(blob);
    const clave = await this.derivaClave(password, this.deBase64(o.salt));
    const descifrado = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: this.deBase64(o.iv) },
      clave,
      this.deBase64(o.ct)
    );
    return this.dec.decode(descifrado);
  }

  /** Devuelve la clave pública guardada en el blob (sin descifrar), si la hay. */
  publicaDe(blob: string): string {
    try {
      return JSON.parse(blob).pub || '';
    } catch {
      return '';
    }
  }
}
