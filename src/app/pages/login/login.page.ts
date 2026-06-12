import { Component } from '@angular/core';
import { LoadingController, NavController } from '@ionic/angular';
import { StorageService } from 'src/app/services/storage.service';



var md5 = require('md5');

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
})
export class LoginPage  {
  nombre: string = 'Login';

  parametros: string = '';
  paso: string = '';
  usuario = {
    nombre: '',
    clave: '',
    email: ''
  }

  
  constructor(
    private estado: StorageService,
    private navCtrl: NavController
  ) { }


  //--------------------------------------------------------------------------------------------------

  async onClick() {
      console.log('🔐 [LOGIN] Intento de login con usuario:', this.usuario.nombre);
      
      if (this.usuario.nombre!=''){
        var hayUsuario:boolean=this.estado.activarUsuario(this.usuario.nombre);
        
        console.log('🔍 [LOGIN] Resultado búsqueda usuario:', JSON.stringify({
          usuario: this.usuario.nombre,
          encontrado: hayUsuario,
          estadoActual: this.estado.hayUsuario,
          usuarioActual: this.estado.usuarioActual
        }));
        
        if (!hayUsuario) {
          console.log("👤 [LOGIN] Usuario no existe, creando nuevo usuario");
          let hayError = false;

            this.paso = 'Verificando usuario...';
            this.estado.nuevoUsuario();
            this.estado.usuario.login=this.usuario.nombre;
            console.log('🔄 [LOGIN] Navegando a password para nuevo usuario');
            this.navCtrl.navigateForward('/password');
          
        } else {
          console.log("✅ [LOGIN] Usuario existe, navegando a tiendas:", this.usuario.nombre);
          console.log('📊 [LOGIN] Datos del usuario existente:', JSON.stringify({
            login: this.estado.usuario.login,
            clase: this.estado.usuario.clase,
            monedero: this.estado.usuario.monedero?.cuenta?.estado
          }));
          this.navCtrl.navigateForward('/main/tiendas');
        }
      } else {
        console.warn('⚠️ [LOGIN] Nombre de usuario vacío');
      }
  }

  //--------------------------------------------------------------------------------------------------


}
