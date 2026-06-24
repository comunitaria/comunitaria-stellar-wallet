import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Monedero, Comercio, logeoResponse, Usuario, Cuenta } from 'src/app/interfaces';
import { environment } from 'src/environments/environment';
import { interval,firstValueFrom } from 'rxjs';
import { StorageService } from 'src/app/services/storage.service';
import { KeystoreService } from 'src/app/services/keystore.service';

const SERVIDOR = environment.servidorVst;
const MS_REFRESCO=60000;

@Injectable({
  providedIn: 'root'
})
export class ComunitariaService {
  public token:string='';
  public refrescarUsuario:boolean=false;

  constructor(private http: HttpClient, private estado:StorageService, private keystore:KeystoreService) {
    interval(MS_REFRESCO).subscribe(()=>{
      if (this.refrescarUsuario){
        this.actualizaMisDatos(true);
      }
    });
  }

  async getEstadoCuenta(cuenta = '', token = '') {
    return new Promise((res, rej) => {    
      const headers = new HttpHeaders()
        .set('Authorization', 'Bearer ' + token)
        .set('ngrok-skip-browser-warning', 'true');    
    
      this.http.get<logeoResponse>(SERVIDOR + "cuenta/" + cuenta, { headers: headers }).subscribe(
        {
          next: (valor) => {
console.log('valor',valor );
            res(valor);

          }, error: (err) => {
            rej('');
          }
        }
      );


    });

  }

  //-------------------------------------------------------------------------------------------------

  async registrarCuenta():Promise<void> {
  //Codigos 40-49 
  try{
    await this.actualizaToken();
  }
  catch(error){
    throw error;
  }
  if (this.token!=''){
      let headers = new HttpHeaders()
        .set('Authorization', 'Bearer ' + this.token)
        .set('Content-Type', 'application/json')
        .set('ngrok-skip-browser-warning', 'true');
      try{
        var respuesta=await firstValueFrom(this.http.post<Monedero>(SERVIDOR + "cuenta/" + this.estado.usuario.monedero.cuenta.publica, null, { headers: headers }));
        if (respuesta.cuenta){
          this.estado.usuario.monedero.emisora=respuesta.emisora||'';
          this.estado.usuario.monedero.distribuidora=respuesta.distribuidora||'';
          this.estado.usuario.monedero.nombreMoneda=respuesta.cripto||'';
          this.estado.usuario.monedero.cuenta.estado=respuesta.cuenta.estado||'local';
        }
        else
          throw {codigo:42, modulo:'comunitaria', mensaje:'No consigo registro'};
      }
      catch(error:any){
        if (error.modulo)
          throw  error;
        else
          throw {codigo:30,  modulo:'comunitaria', mensaje:JSON.stringify(error, Object.getOwnPropertyNames(error))};
      }
    }
  }

  //-------------------------------------------------------------------------------------------------

  async autorizarCuenta():Promise<true> {
    //Codigos 30-39 
    try{
      await this.actualizaToken();
    }
    catch(error){
      throw error;
    }
    if (this.token!=''){
      let headers = new HttpHeaders()
        .set('Authorization', 'Bearer ' + this.token)
        .set('Content-Type', 'application/json')
        .set('ngrok-skip-browser-warning', 'true');
      try{
        var respuesta=await firstValueFrom(this.http.post<Monedero>(SERVIDOR + "cuenta/" + this.estado.usuario.monedero.cuenta.publica + "/autorizacion", null, { headers: headers }));
        if (respuesta.cuenta){
          this.estado.usuario.monedero.cuenta.estado=respuesta.cuenta.estado||'trustline';
          return true;
        }
        else
          throw {codigo:32, modulo:'comunitaria', mensaje:'No consigo autorizacion'};
      }
      catch(error:any){
        if (error.modulo)
          throw  error;
        else
          throw {codigo:30,  modulo:'comunitaria', mensaje:JSON.stringify(error, Object.getOwnPropertyNames(error))};
      }
    }
    else{
      throw {codigo:31, modulo:'comunitaria', mensaje:'No consigo token'};
    }

//    headers.set('Accept', '*/*');
//    headers.set('Connection', 'keep-alive');
  
  }

  //-------------------------------------------------------------------------------------------------


  async leeMiInfo():Promise<any> {
    //Codigos 1-9
    console.log('📡 [COMUNITARIA] Iniciando leeMiInfo');
    console.log('🔑 [COMUNITARIA] Usuario para token:', {
      login: this.estado.usuario?.login,
      passwordPresente: this.estado.usuario?.password ? 'sí' : 'no',
      tokenActual: this.token ? 'presente' : 'vacío'
    });
    
    try{
        await this.actualizaToken();
        console.log('✅ [COMUNITARIA] Token actualizado correctamente');
    }
    catch(error){
        console.error('❌ [COMUNITARIA] Error actualizando token:', error);
        throw error;
    }
    if (this.token!=''){
      let headers = new HttpHeaders()
        .set('Authorization', 'Bearer ' + this.token)
        .set('Content-Type', 'application/json')
        .set('ngrok-skip-browser-warning', 'true');
      
      console.log('📡 [COMUNITARIA] Realizando petición GET /usuario');
      console.log('🌐 [COMUNITARIA] URL:', SERVIDOR + "usuario");
      console.log('🔑 [COMUNITARIA] Headers:', headers);
      
      try{
        // Let's try to get the response as text first to see what we're getting
        const textResponse = await firstValueFrom(this.http.get(SERVIDOR + "usuario", { 
          headers: headers, 
          responseType: 'text' 
        }));
        console.log('📄 [COMUNITARIA] Respuesta como texto:', textResponse.substring(0, 500) + '...');
        
        // Now try to parse it as JSON manually
        let response;
        try {
          response = JSON.parse(textResponse);
          console.log('✅ [COMUNITARIA] JSON parseado correctamente:', response);
        } catch (parseError) {
          console.error('❌ [COMUNITARIA] Error parseando JSON:', parseError);
          console.error('📄 [COMUNITARIA] Contenido recibido (primeros 1000 chars):', textResponse.substring(0, 1000));
          throw new Error('Servidor retornó HTML en lugar de JSON');
        }
        
        return response;
      }
      catch(error:any){
        console.error('❌ [COMUNITARIA] Error en petición GET /usuario:');
        console.error('📊 Status:', error?.status);
        console.error('📄 StatusText:', error?.statusText);
        console.error('💬 Message:', error?.message);
        console.error('🌐 URL:', error?.url);
        console.error('🔍 Error completo:', JSON.stringify(error, Object.getOwnPropertyNames(error)));
        
        if (error.modulo)
          throw  error;
        else
          throw {codigo:2,  modulo:'comunitaria', mensaje:JSON.stringify(error, Object.getOwnPropertyNames(error))};
      }
    }
    else{
      console.error('❌ [COMUNITARIA] No se pudo obtener token');
      throw {codigo:1, modulo:'comunitaria', mensaje:'No consigo token'};
    }
  }
  //-------------------------------------------------------------------------------------------------
  async actualizaToken():Promise<boolean>{
    //Codigos 10-19
    console.log('🔑 [COMUNITARIA] Actualizando token');
    console.log('📊 [COMUNITARIA] Token actual:', this.token ? 'presente' : 'vacío');
    console.log('🌐 [COMUNITARIA] Servidor base:', SERVIDOR);
    
    if (this.token!='') {
      console.log('✅ [COMUNITARIA] Token ya existe, no es necesario actualizar');
      return true;
    }
    
    let headers = new HttpHeaders()
      .set('Content-Type', 'application/x-www-form-urlencoded')
      .set('ngrok-skip-browser-warning', 'true');
    const body = new HttpParams()
      .set('username', this.estado.usuario.login||'')
      .set('password', this.estado.usuario.password||'')
      .set('grant_type', 'password');
    
    console.log('📡 [COMUNITARIA] Realizando petición POST /login');
    console.log('🌐 [COMUNITARIA] URL completa:', SERVIDOR + "login");
    console.log('📝 [COMUNITARIA] Datos de login:', {
      username: this.estado.usuario.login,
      passwordPresente: this.estado.usuario.password ? 'sí' : 'no',
      grant_type: 'password'
    });
    
    try{
      var respuesta:logeoResponse=await firstValueFrom(this.http.post<logeoResponse>(SERVIDOR + "login", body, { headers: headers }));
      console.log('✅ [COMUNITARIA] Respuesta de login:', respuesta);
      
      if (respuesta.access_token&&respuesta.access_token!=''){
        this.token=respuesta.access_token;
        console.log('✅ [COMUNITARIA] Token obtenido correctamente');
        return true;
      }
      else{
        this.token='';
        console.error('❌ [COMUNITARIA] Respuesta sin token válido');
        throw {codigo:11, modulo:'comunitaria', mensaje:'No consigo token'};
      }
    }
    catch(error:any){
      console.error('❌ [COMUNITARIA] Error en petición de login:');
      console.error('📊 Status:', error?.status);
      console.error('📄 StatusText:', error?.statusText);
      console.error('💬 Message:', error?.message);
      console.error('🌐 URL:', error?.url);
      console.error('📝 Body enviado:', body.toString());
      console.error('🔍 Error completo:', JSON.stringify(error, Object.getOwnPropertyNames(error)));
      
      if (error.modulo)
          throw  error;
      else
        throw {codigo:10,  modulo:'comunitaria', mensaje:JSON.stringify(error, Object.getOwnPropertyNames(error))};
    }
  }
  private async actualizaComercio(id:any){
    const comercio=await this.getUnComercio(id);
    if (comercio){
      this.estado.comercios[id]=comercio;
      this.estado.archivaComercios();
    }
  }
  public async actualizaMisDatos(refrescando=false):Promise<boolean>{
    //Codigos 20-29 
    console.log('🔄 [COMUNITARIA] Actualizando datos del usuario, refrescando:', refrescando);
    console.log('👤 [COMUNITARIA] Usuario actual:', {
      login: this.estado.usuario?.login,
      clase: this.estado.usuario?.clase,
      hayUsuario: this.estado.hayUsuario
    });
    
    this.refrescarUsuario=refrescando;
    try{
        console.log('📡 [COMUNITARIA] Solicitando información al servidor...');
        var miInfo=await this.leeMiInfo();
        console.log('✅ [COMUNITARIA] Información recibida del servidor:', {
          id: miInfo.id,
          clase: miInfo.clase,
          nombre: miInfo.nombre,
          moneda: miInfo.moneda ? 'presente' : 'ausente',
          rawResponse: miInfo
        });
        
        if (miInfo.moneda){
          let usuario:Usuario={} as Usuario;
          usuario.id=miInfo.id||'';
          usuario.clase=miInfo.clase||'';
          usuario.nombre=miInfo.nombre||'';
          usuario.apellidos=miInfo.apellidos||'';
          usuario.autorizado_en={
              clase: (miInfo.autorizado_en||{clase:''}).clase,
              texto: (miInfo.autorizado_en||{texto:''}).texto
          };
          usuario.correo=miInfo.correo||'';
          usuario.direccion=miInfo.direccion||'';
          usuario.movil=miInfo.movil||'';
          usuario.monedero={
                  nodo:miInfo.moneda.nodo,
                  red: miInfo.moneda.red,
                  nombreMoneda:miInfo.moneda.cripto,
                  emisora:miInfo.moneda.emisora,
                  distribuidora:miInfo.moneda.distribuidora,
                  cuenta: (this.estado.usuario.monedero&&this.estado.usuario.monedero.cuenta&&(this.estado.usuario.monedero.cuenta.privada||this.estado.usuario.monedero.cuenta.publica))?JSON.parse(JSON.stringify(this.estado.usuario.monedero.cuenta)):{} as Cuenta};
          usuario.comercios=[];
          
          console.log('💰 [COMUNITARIA] Información de moneda procesada:', {
            nodo: usuario.monedero.nodo,
            nombreMoneda: usuario.monedero.nombreMoneda,
            cuentaExistente: this.estado.usuario.monedero?.cuenta?.privada ? 'sí' : 'no'
          });
          
          if (miInfo.comercios){
            console.log('🏪 [COMUNITARIA] Procesando comercios:', miInfo.comercios.length);
            for(var l1 in miInfo.comercios ){
              var estaba=false;
              for(var l2 in this.estado.usuario.comercios){
                if (this.estado.usuario.comercios[l2].id==miInfo.comercios[l1].id){
                  if (this.estado.usuario.comercios[l2].hash!=miInfo.comercios[l1].hash){
                    this.actualizaComercio(miInfo.comercios[l1].id);
                  }
                  estaba=true;
                  break;
                }
              }
              if (!estaba){
                this.actualizaComercio(miInfo.comercios[l1].id);
              }
              if (!this.estado.comercios[miInfo.comercios[l1].id]){
                this.actualizaComercio(miInfo.comercios[l1].id);
              }
            }
          }
          usuario.comercios=JSON.parse(JSON.stringify(miInfo.comercios));
          console.log('Ha leido tiendas');
          await this.estado.actualizaUsuarioYGrabaSiEso(usuario);
          // Migra/crea el monedero custodiado si hace falta (legacy → adopción).
          await this.asegurarMonederoCustodial();
        }
        return true;
      }
      catch(error:any){
        console.error('❌ [COMUNITARIA] Error en actualizaMisDatos:');
        console.error('📊 Status:', error?.status);
        console.error('📄 StatusText:', error?.statusText);
        console.error('💬 Message:', error?.message);
        console.error('🌐 URL:', error?.url);
        console.error('🔍 Error completo:', JSON.stringify(error, Object.getOwnPropertyNames(error)));
        
        if (error.modulo)
          throw  error;
        else
          throw {codigo:20, modulo:'comunitaria', mensaje:'Fallo datos '+JSON.stringify(error, Object.getOwnPropertyNames(error))};
      }
    
  }

  async getUnComercio(idComercio = '') {
    //Codigos 50-59
    try{
      await this.actualizaToken();
    }
    catch(error){
      throw error;
    }
    if (this.token!=''){
      let headers = new HttpHeaders()
        .set('Authorization', 'Bearer ' + this.token)
        .set('Content-Type', 'application/json')
        .set('ngrok-skip-browser-warning', 'true');
      try{
        return firstValueFrom(this.http.get<any>(SERVIDOR + "comercio/" + idComercio, { headers: headers }));
      }
      catch(error:any){
        if (error.modulo)
          throw  error;
        else
          throw {codigo:50,  modulo:'comunitaria', mensaje:JSON.stringify(error, Object.getOwnPropertyNames(error))};
      }
    }
    else{
      throw {codigo:51, modulo:'comunitaria', mensaje:'No consigo token'};
    }

  }

  //-------------------------------------------------------------------------------------------------

  // Descarga el monedero cifrado (keystore) del usuario. Devuelve '' si no tiene.
  async bajarKeystore():Promise<string> {
    //Codigos 60-69
    try{
      await this.actualizaToken();
    }
    catch(error){
      throw error;
    }
    if (this.token==''){
      throw {codigo:61, modulo:'comunitaria', mensaje:'No consigo token'};
    }
    let headers = new HttpHeaders()
      .set('Authorization', 'Bearer ' + this.token)
      .set('ngrok-skip-browser-warning', 'true');
    try{
      const respuesta:any = await firstValueFrom(this.http.get<any>(SERVIDOR + "keystore", { headers: headers }));
      return (respuesta && respuesta.keystore) ? respuesta.keystore : '';
    }
    catch(error:any){
      if (error?.status==404) return '';
      if (error.modulo)
        throw  error;
      else
        throw {codigo:60,  modulo:'comunitaria', mensaje:JSON.stringify(error, Object.getOwnPropertyNames(error))};
    }
  }

  //-------------------------------------------------------------------------------------------------

  // Sube el monedero cifrado (keystore) del usuario al servidor.
  async subirKeystore(blob:string):Promise<void> {
    //Codigos 70-79
    try{
      await this.actualizaToken();
    }
    catch(error){
      throw error;
    }
    if (this.token==''){
      throw {codigo:71, modulo:'comunitaria', mensaje:'No consigo token'};
    }
    let headers = new HttpHeaders()
      .set('Authorization', 'Bearer ' + this.token)
      .set('Content-Type', 'application/json')
      .set('ngrok-skip-browser-warning', 'true');
    try{
      await firstValueFrom(this.http.post(SERVIDOR + "keystore", { keystore: blob }, { headers: headers }));
    }
    catch(error:any){
      if (error.modulo)
        throw  error;
      else
        throw {codigo:70,  modulo:'comunitaria', mensaje:JSON.stringify(error, Object.getOwnPropertyNames(error))};
    }
  }

  //-------------------------------------------------------------------------------------------------

  // Re-cifra el keystore con una contraseña nueva SIN cambiar la wallet.
  // Llamar al cambiar la contraseña del usuario (descifra con la vieja, cifra con la nueva).
  async recifraKeystore(passwordVieja:string, passwordNueva:string):Promise<boolean> {
    //Codigos 80-89
    const blob = await this.bajarKeystore();
    if (!blob) return false;
    const secreto = await this.keystore.descifrar(blob, passwordVieja);
    const publica = this.keystore.publicaDe(blob);
    const nuevoBlob = await this.keystore.cifrar(secreto, passwordNueva, publica);
    await this.subirKeystore(nuevoBlob);
    return true;
  }

  //-------------------------------------------------------------------------------------------------

  // Obtiene (creándolo si hace falta) el link de consulta de saldo para empleados.
  // Solo aplica a comercios. Devuelve { token, url }.
  async obtenerTokenConsulta():Promise<{token:string, url:string}> {
    //Codigos 90-99
    try{
      await this.actualizaToken();
    }
    catch(error){
      throw error;
    }
    if (this.token==''){
      throw {codigo:91, modulo:'comunitaria', mensaje:'No consigo token'};
    }
    let headers = new HttpHeaders()
      .set('Authorization', 'Bearer ' + this.token)
      .set('ngrok-skip-browser-warning', 'true');
    try{
      const r:any = await firstValueFrom(this.http.get<any>(SERVIDOR + "tokenConsulta", { headers: headers }));
      return { token: r?.token || '', url: r?.url || '' };
    }
    catch(error:any){
      if (error.modulo)
        throw  error;
      else
        throw {codigo:90,  modulo:'comunitaria', mensaje:JSON.stringify(error, Object.getOwnPropertyNames(error))};
    }
  }

  //-------------------------------------------------------------------------------------------------
  // ===== CUSTODIA: el servidor genera/guarda la clave y firma. La app no firma. =====

  // Crea o recupera el monedero custodiado del usuario. Si pasás 'secreto' (la
  // clave local de un usuario legacy), el servidor la ADOPTA en su misma cuenta
  // (migración sin rotar). Devuelve la cuenta { publica, estado, ... }.
  async crearMonedero(secreto:string=''):Promise<Cuenta> {
    //Codigos 100-109
    await this.actualizaToken();
    if (this.token==''){ throw {codigo:101, modulo:'comunitaria', mensaje:'No consigo token'}; }
    let headers = new HttpHeaders()
      .set('Authorization', 'Bearer ' + this.token)
      .set('Content-Type', 'application/json')
      .set('ngrok-skip-browser-warning', 'true');
    try{
      const r:any = await firstValueFrom(this.http.post<any>(SERVIDOR + "monedero", { secreto: secreto }, { headers: headers }));
      if (r && r.cuenta){
        this.estado.usuario.monedero.emisora=r.emisora||this.estado.usuario.monedero.emisora;
        this.estado.usuario.monedero.distribuidora=r.distribuidora||this.estado.usuario.monedero.distribuidora;
        this.estado.usuario.monedero.nombreMoneda=r.cripto||this.estado.usuario.monedero.nombreMoneda;
        return r.cuenta as Cuenta;
      }
      throw {codigo:102, modulo:'comunitaria', mensaje:'No consigo monedero'};
    }
    catch(error:any){
      if (error.modulo) throw error;
      throw {codigo:100, modulo:'comunitaria', mensaje:JSON.stringify(error, Object.getOwnPropertyNames(error))};
    }
  }

  // Pago a un comercio (el servidor firma con la clave custodiada del usuario).
  async pagar(comercioId:any, cantidad:number):Promise<boolean> {
    //Codigos 110-119
    await this.actualizaToken();
    if (this.token==''){ throw {codigo:111, modulo:'comunitaria', mensaje:'No consigo token'}; }
    let headers = new HttpHeaders()
      .set('Authorization', 'Bearer ' + this.token)
      .set('Content-Type', 'application/json')
      .set('ngrok-skip-browser-warning', 'true');
    try{
      const r:any = await firstValueFrom(this.http.post<any>(SERVIDOR + "pagar", { comercio: comercioId, cantidad: cantidad }, { headers: headers }));
      return r && r.tipo==='exito';
    }
    catch(error:any){
      const msg = error?.error?.mensaje || error?.mensaje || 'Pago rechazado';
      throw {codigo:110, modulo:'comunitaria', mensaje: msg};
    }
  }

  // Canje: el comercio transfiere a la distribuidora (firma server-side).
  async canjear(cantidad:number):Promise<boolean> {
    //Codigos 120-129
    await this.actualizaToken();
    if (this.token==''){ throw {codigo:121, modulo:'comunitaria', mensaje:'No consigo token'}; }
    let headers = new HttpHeaders()
      .set('Authorization', 'Bearer ' + this.token)
      .set('Content-Type', 'application/json')
      .set('ngrok-skip-browser-warning', 'true');
    try{
      const r:any = await firstValueFrom(this.http.post<any>(SERVIDOR + "canjear", { cantidad: cantidad }, { headers: headers }));
      return r && r.tipo==='exito';
    }
    catch(error:any){
      const msg = error?.error?.mensaje || error?.mensaje || 'Canje rechazado';
      throw {codigo:120, modulo:'comunitaria', mensaje: msg};
    }
  }

  // Asegura que el usuario tenga monedero CUSTODIADO. Idempotente:
  // - ya custodial (tiene pública, no privada) → no hace nada.
  // - legacy (tiene privada local) → la adopta en el servidor y borra la local.
  // - sin cuenta → la crea en el servidor.
  async asegurarMonederoCustodial():Promise<void> {
    //Codigos 130-139
    if (!this.estado.hayUsuario) return;
    const cuenta = this.estado.usuario.monedero?.cuenta;
    if (cuenta && cuenta.publica && !cuenta.privada) return; // ya custodial
    const secretoLocal = cuenta?.privada || '';
    try{
      const nueva = await this.crearMonedero(secretoLocal);
      if (nueva && nueva.publica){
        this.estado.usuario.monedero.cuenta = {
          publica: nueva.publica,
          estado: nueva.estado,
          balanceCripto: nueva.balanceCripto,
          balanceXLM: nueva.balanceXLM,
          nivelDeCarga: nueva.nivelDeCarga
        } as Cuenta; // sin privada: la custodia la tiene el servidor
        await this.estado.archivaUsuarios();
      }
    }
    catch(error){
      console.error('No se pudo asegurar el monedero custodiado', error);
    }
  }

  //-------------------------------------------------------------------------------------------------

  // Resuelve claves públicas (con G) al nombre de su titular (beneficiario/comercio/ONG).
  // Devuelve un mapa { clave: nombre }.
  async nombres(claves:string[]):Promise<{[clave:string]:string}> {
    //Codigos 140-149
    if (!claves || claves.length===0) return {};
    await this.actualizaToken();
    if (this.token==''){ throw {codigo:141, modulo:'comunitaria', mensaje:'No consigo token'}; }
    let headers = new HttpHeaders()
      .set('Authorization', 'Bearer ' + this.token)
      .set('Content-Type', 'application/json')
      .set('ngrok-skip-browser-warning', 'true');
    try{
      const r:any = await firstValueFrom(this.http.post<any>(SERVIDOR + "nombres", { claves: claves }, { headers: headers }));
      return r || {};
    }
    catch(error:any){
      if (error.modulo) throw error;
      throw {codigo:140, modulo:'comunitaria', mensaje:JSON.stringify(error, Object.getOwnPropertyNames(error))};
    }
  }

  //-------------------------------------------------------------------------------------------------

}
