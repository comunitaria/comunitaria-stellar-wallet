import { Injectable } from '@angular/core';
import * as StellarSdk from '@stellar/stellar-sdk';
import { StorageService } from './storage.service';

/**
 * Modelo custodial: la app NO firma ni guarda claves privadas. Las escrituras
 * (pago, canje, alta de monedero) las hace el servidor (ComunitariaService).
 * Aquí solo quedan LECTURAS contra Horizon por la clave pública, que son
 * datos públicos on-chain y no requieren firma.
 */
@Injectable({
  providedIn: 'root'
})
export class StellarService {

  constructor(private estado:StorageService) { }

  async miSaldo():Promise<void> {
    //Codigos 10-19
    try{
      const servidor = new StellarSdk.Horizon.Server(this.estado.usuario.monedero.nodo!);
      var cuentaOrigen = await servidor.loadAccount(this.estado.usuario.monedero.cuenta.publica!);
      cuentaOrigen.balances.forEach((moneda:any) => {
          if (moneda.asset_type == "credit_alphanum4") {
            this.estado.usuario.monedero.cuenta.balanceCripto = moneda.balance;
          }
          if (moneda.asset_type == "native") {
            this.estado.usuario.monedero.cuenta.balanceXLM = moneda.balance;
          }
        });
    }
    catch(error:any){
      if (error.modulo)
          throw  error;
      else
        throw {codigo: 10,  modulo:'stellar', mensaje:JSON.stringify(error, Object.getOwnPropertyNames(error))};
    }
  }

  async transacciones():Promise<any> {
    //Codigos 40-49
    try{
      const servidor = new StellarSdk.Horizon.Server(this.estado.usuario.monedero.nodo!);
      var lista = await servidor.payments().forAccount(this.estado.usuario.monedero.cuenta.publica!).cursor('now').order('desc').limit(200).call();
      return lista;
    }
    catch(error:any){
      if (error.modulo)
          throw  error;
      else
        throw {codigo: 40,  modulo:'stellar', mensaje:JSON.stringify(error, Object.getOwnPropertyNames(error))};
    }
  }

  public avisaDePago(callback:(mensaje:any)=>void):()=>void{
    //Codigos 50-59
    try{
      const servidor = new StellarSdk.Horizon.Server(this.estado.usuario.monedero.nodo!);
      return servidor.payments().forAccount(this.estado.usuario.monedero.cuenta.publica!).cursor('now').stream({onmessage: callback});
    }
    catch(error:any){
      if (error.modulo)
          throw  error;
      else
        throw {codigo: 50,  modulo:'stellar', mensaje:JSON.stringify(error, Object.getOwnPropertyNames(error))};
    }
  }

}
