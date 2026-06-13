import { Component, OnInit } from '@angular/core';
import { LoadingController, NavController } from '@ionic/angular';
import { StorageService } from 'src/app/services/storage.service';
import { StellarService } from 'src/app/services/stellar.service';
import { ComunitariaService } from 'src/app/services/comunitaria.service';
import { interval, Observable } from 'rxjs';

@Component({
  selector: 'app-inicial',
  templateUrl: './inicial.page.html',
  styleUrls: ['./inicial.page.scss'],
})
export class InicialPage implements OnInit {
private hayLogin:boolean=false;
private iniciado:boolean=false;
private periodico:Observable<number>;
public cargada:boolean=false;

  constructor(
    private navCtrl: NavController,
    private estado: StorageService,
    private loadingCtrl: LoadingController,
    private comunitaria: ComunitariaService
  ) { 
    this.periodico=interval(1000);
  }

  //--------------------------------------------------------------------------------------------------


  //--------------------------------------------------------------------------------------------------

  ngOnInit() {
    console.log('🚀 [INICIAL] ngOnInit iniciado');
    this.iniciar();
    const ciclo=this.periodico.subscribe((intervalos)=>{
      console.log(`⏱️ [INICIAL] Intervalo ${intervalos}, iniciado: ${this.iniciado}, hayLogin: ${this.hayLogin}`);
      if (this.iniciado&&(intervalos>6)){
        ciclo.unsubscribe();
        const destinoNavegacion = this.hayLogin?'/main'+(this.estado.usuario.clase=='comercio'?'/test':''):'/login';
        console.log('🧭 [INICIAL] Navegando a:', destinoNavegacion);
        console.log('📊 [INICIAL] Estado final navegación:', {
          hayLogin: this.hayLogin,
          claseUsuario: this.estado.usuario?.clase,
          usuarioLogin: this.estado.usuario?.login
        });
        this.navCtrl.navigateForward(destinoNavegacion);
      }
    });
    
  }


  async iniciar() {
    // Cargamos los parámetros si existen
    console.log('🚀 [INICIAL] Inicio de aplicación');
    try{
      await this.estado.cargar();
      console.log('✅ [INICIAL] Storage cargado correctamente');
      console.log('📊 [INICIAL] Estado actual:', {
        hayUsuario: this.estado.hayUsuario,
        usuarioActual: this.estado.usuarioActual,
        totalUsuarios: this.estado.usuarios?.length || 0,
        usuarios: this.estado.usuarios?.map(u => ({ login: u.login, actual: u.actual }))
      });
    }
    catch(error){
      console.error('❌ [INICIAL] Error cargando storage:', error);
    }
   
    if (!this.estado.hayUsuario) {
        console.log('👤 [INICIAL] No hay usuario activo, redirigiendo a login');
        // No sabemos el último usuario que entró, nos vamos a la ventana de login

    } else {
        try{
          console.log('✅ [INICIAL] Usuario encontrado:', {
            login: this.estado.usuario.login,
            clase: this.estado.usuario.clase,
            monedero: this.estado.usuario.monedero?.cuenta?.estado
          });
          await this.comunitaria.actualizaMisDatos(true);
          console.log('✅ [INICIAL] Datos actualizados correctamente');
          this.hayLogin=true;
        }
        catch(error:any){
          const errorDetails = {
            error: error,
            errorString: JSON.stringify(error, Object.getOwnPropertyNames(error)),
            status: error?.status,
            statusText: error?.statusText,
            message: error?.message
          };
          console.error('❌ [INICIAL] Error actualizando datos del usuario:', JSON.stringify(errorDetails, null, 2));
          console.log('🔄 [INICIAL] Limpiando sesión y redirigiendo a login');
          this.estado.hayUsuario = false;
        }
    }
    this.iniciado=true;
  }
}
