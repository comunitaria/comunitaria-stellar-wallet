import { Component } from '@angular/core';
import { NavController } from '@ionic/angular';
import { ComunitariaService } from 'src/app/services/comunitaria.service';
import { StorageService } from 'src/app/services/storage.service';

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
    private navCtrl: NavController
  ) {
  }

  ionViewWillEnter(){
    this.paso=0;
  }

  // Alta / acceso: la contraseña solo autentica. El monedero es CUSTODIADO:
  // lo crea/recupera el servidor (actualizaMisDatos → asegurarMonederoCustodial).
  // La app no genera ni guarda claves privadas.
  async onClick() {
    try {
      this.paso=1;
      this.textoPaso = 'Verificando usuario...';
      this.estado.usuario.password=this.usuario.clave;

      this.paso=2;
      this.textoPaso = 'Preparando monedero...';
      await this.comunitaria.actualizaMisDatos(true);

      // Reintento puntual por si el monedero quedó a medias.
      if (this.estado.usuario.monedero?.cuenta?.estado!=='autorizada'){
        await this.comunitaria.asegurarMonederoCustodial();
      }
      if (this.estado.usuario.monedero?.cuenta?.estado!=='autorizada'){
        throw {codigo:80, modulo:'password', mensaje:'No se pudo preparar el monedero'};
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
      this.textoPaso = "Error creando cuenta de usuario";
      setTimeout(()=>{
        this.paso=0;
      },5000);
      console.log(error);
    }
  }

}
