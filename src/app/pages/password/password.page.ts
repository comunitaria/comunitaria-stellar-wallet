import { Component, OnInit } from '@angular/core';
import { NavController } from '@ionic/angular';
import { timer } from 'rxjs';
import { ComunitariaService } from 'src/app/services/comunitaria.service';
import { StellarService } from 'src/app/services/stellar.service';
import { StorageService } from 'src/app/services/storage.service';
import { KeystoreService } from 'src/app/services/keystore.service';

@Component({
  selector: 'app-password',
  templateUrl: './password.page.html',
  styleUrls: ['./password.page.scss'],
})
export class PasswordPage {

  
  nombre: string = 'Login';

  textoPaso: string = '';
  paso:number=0;
  cuadroCheck:string='';
  usuario = {
    nombre: '',
    clave: '',
    email: ''
  }

  
  constructor(
    private comunitaria: ComunitariaService,
    private estado: StorageService,
    private stellar: StellarService,
    private navCtrl: NavController,
    private keystore: KeystoreService
  ) {

  }

  ionViewWillEnter(){
    this.paso=0;
  }

  async onClick() {

    let hayError: boolean = false;
    
        console.log("el usuario no existe");
    
        // Creamos la cuenta
        try {
          this.paso=1;
          this.textoPaso = 'Verificando usuario...';
          this.estado.usuario.password=this.usuario.clave;
          await this.comunitaria.actualizaMisDatos(true);

          // Intentamos recuperar el monedero existente (keystore) desde el servidor.
          // Si el usuario ya tenía wallet, se restaura LA MISMA en este dispositivo;
          // así no se genera una nueva ni se huérfanan fondos.
          this.paso=2;
          this.textoPaso = 'Recuperando monedero...';
          let restaurada=false;
          let blob='';
          try {
            blob = await this.comunitaria.bajarKeystore();
          } catch(e){
            blob='';
          }
          if (blob){
            // Hay copia: la desciframos con la contraseña y restauramos la misma cuenta.
            try {
              const secreto = await this.keystore.descifrar(blob, this.usuario.clave);
              this.stellar.restaurarCuenta(secreto);
              restaurada=true;
            } catch(e){
              // El login ya validó la contraseña contra el servidor (actualizaMisDatos).
              // Si aun así el blob no descifra, fue cifrado con OTRA contraseña (reseteada).
              // En ese caso rotamos: generamos una wallet nueva (el servidor migra el saldo
              // de la anterior) y la re-respaldamos abajo. No es un typo: la contraseña ya
              // es correcta para el servidor.
              console.warn('Keystore no descifrable (contraseña reseteada?), se rota la wallet', e);
              restaurada=false;
            }
          }

          if (!restaurada){
            // Usuario nuevo, o rotación por keystore viejo: generamos una wallet aleatoria...
            this.textoPaso = 'Solicitando monedero...';
            await this.stellar.nuevaCuenta();
            // ...y la respaldamos YA. Si el alta falla a mitad y se reintenta, bajarKeystore
            // recupera ESTA misma wallet en vez de generar otra (evita huérfanar fondos en
            // reintentos dentro de la misma sesión).
            await this.respaldaKeystore();
          }

          await this.comunitaria.registrarCuenta();
          var intentos=0;
          while(this.estado.usuario.monedero.cuenta.estado!='autorizada'){
            intentos++;
            if (intentos>5) break; //Puede haber un intento inicial fallido, por token caducado
            switch (this.estado.usuario.monedero.cuenta.estado){
              case 'local':
                this.comunitaria.token=''; //Token caducado? se solicita uno nuevo
                this.paso=2;
                this.textoPaso = 'Solicitando monedero...';
                await this.comunitaria.registrarCuenta();
                break;
              case 'creada':
                this.paso=3;
                this.textoPaso = 'Abriendo conexión...';
                await this.stellar.lineaConfianza();
                break;
              case 'trustline':
                this.paso=4;
                this.textoPaso = 'Solicitando autorización...';
                await this.comunitaria.autorizarCuenta();
                break;
            }
          }

          this.estado.archivaUsuarios();
          this.paso=5;
          this.textoPaso = 'Monedero operativo!';
          setTimeout(()=>{
            this.paso=6;
            setTimeout(()=>{
              this.navCtrl.navigateForward('/main/tiendas');
            },3000);
            
          },2000);
          
        } catch (error) {
          this.paso=-1;
          this.textoPaso = "Error creando cuenta de usuario"
          setTimeout(()=>{
            this.paso=0;
          },5000);
          hayError = true;
          console.log(error);
        }

  }

  //--------------------------------------------------------------------------------------------------

  // Sube al servidor la copia cifrada (keystore) de la wallet actual. Best-effort:
  // si falla no rompe el alta (el próximo intento la respaldará de nuevo).
  private async respaldaKeystore(){
    try {
      const secreto = this.estado.usuario.monedero.cuenta.privada || '';
      const publica = this.estado.usuario.monedero.cuenta.publica || '';
      if (secreto){
        const blob = await this.keystore.cifrar(secreto, this.usuario.clave, publica);
        await this.comunitaria.subirKeystore(blob);
      }
    } catch(e){
      console.error('No se pudo respaldar el keystore', e);
    }
  }

}
