import { Component } from '@angular/core';
import { LoadingController, NavController } from '@ionic/angular';
import { StorageService } from 'src/app/services/storage.service';
import { ComunitariaService } from 'src/app/services/comunitaria.service';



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
    private navCtrl: NavController,
    private comunitaria: ComunitariaService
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
          // Refresca datos y asegura el monedero custodiado (migra legacy si hace falta).
          try { await this.comunitaria.actualizaMisDatos(true); } catch(e){ console.warn('No se pudo refrescar al entrar', e); }
          this.navCtrl.navigateForward('/main/tiendas');
        }
      } else {
        console.warn('⚠️ [LOGIN] Nombre de usuario vacío');
      }
  }

  //--------------------------------------------------------------------------------------------------


}
