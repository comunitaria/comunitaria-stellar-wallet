import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { IonInput, LoadingController } from '@ionic/angular';
import { StellarService } from 'src/app/services/stellar.service';
import { StorageService } from 'src/app/services/storage.service';
import { ComunitariaService } from 'src/app/services/comunitaria.service';

@Component({
  selector: 'app-reintegro',
  templateUrl: './reintegro.page.html',
  styleUrls: ['./reintegro.page.scss'],
})
export class ReintegroPage  {
  @ViewChild('ipCantidad', { static: false }) ipCantidad: IonInput | undefined;
  mensaje = '';
  esComercio:boolean=false;
  importeTransferencia:number=0;
  public saldoILLA:string='';
  public sinSaldo:boolean=false;
  public linkSaldo:string='';
  public cargandoLink:boolean=false;

  constructor(
    private stellar: StellarService,
    public estado: StorageService,
  private loadingCtrl: LoadingController,
  private comunitaria: ComunitariaService) {

  }

  ionViewWillEnter() {
    this.importeTransferencia=0;
    this.refrescarSaldo();
    this.esComercio=this.estado.usuario.clase=='comercio';
    
  }
  pulsado(codigo:any){
    console.log(codigo);
    this.ipCantidad!.getInputElement().then(
      inputElement => inputElement.blur()
  );
  }


  //--------------------------------------------------------------------------------------------------

  async showLoading() {
    const loading = await this.loadingCtrl.create({
      showBackdrop: true,
      backdropDismiss: false,
      translucent: true,
      duration: 0,
      mode: "ios"
    });

    loading.present();
  }

  onClick() {


  }

  //--------------------------------------------------------------------------------------------------

  // Genera/obtiene el link de consulta de saldo para empleados (solo lectura).
  async compartirSaldo() {
    this.cargandoLink = true;
    this.mensaje = '';
    try {
      const r = await this.comunitaria.obtenerTokenConsulta();
      this.linkSaldo = r.url;
    } catch (e) {
      this.mensaje = 'No se pudo generar el link';
      console.error('Error obteniendo link de saldo', e);
    }
    this.cargandoLink = false;
  }

  copiarLink() {
    if (this.linkSaldo && (navigator as any).clipboard) {
      (navigator as any).clipboard.writeText(this.linkSaldo);
      this.mensaje = 'Link copiado';
    }
  }

  abrirLink() {
    if (this.linkSaldo) {
      window.open(this.linkSaldo, '_system');
    }
  }

  //--------------------------------------------------------------------------------------------------
  async refrescarSaldo() {
     await this.stellar.miSaldo();
     this.saldoILLA=parseFloat(this.estado.usuario.monedero.cuenta.balanceCripto!).toFixed(2);
    }
  //--------------------------------------------------------------------------------------------------

  botonGrabar() {

    //this.estado.guardarUsuario(usuario);

  }

  botonLeer() {

    var usuarios = this.estado.cargarUsuarios();

    usuarios.then(function (usuario) {
      console.log("muestro usuarios", usuario);
    })
  }

  //-----------------------------------------------------------------------

  async transferirDistribuidora() {
    this.sinSaldo=(this.importeTransferencia>parseFloat(this.saldoILLA));
    if (this.sinSaldo) return;
    if (this.importeTransferencia==0) return;
    this.showLoading();
      try {
          const nombreUsuario = this.estado.usuario?.nombre || 'Usuario';
          const mensajeReintegro = `Reintegro de ${nombreUsuario}`;
          
          console.log('🔄 [REINTEGRO] Iniciando transferencia:', {
            destino: this.estado.usuario.monedero.distribuidora,
            importe: this.importeTransferencia,
            mensaje: mensajeReintegro
          });
          
          this.stellar.TransferirCripto(this.estado.usuario.monedero.distribuidora,this.importeTransferencia, mensajeReintegro);

          setTimeout(() => {
            this.mensaje = 'Transferencia realizada';
            this.refrescarSaldo();
            this.loadingCtrl.dismiss();

          }, 10000);



        } catch (error) {
          this.mensaje = 'Error realizando transferencia';
          console.log('ha petao', error);
          setTimeout(() => {
            this.loadingCtrl.dismiss();
          }, 3000);

        }
      


    }

    

  }


