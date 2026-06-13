import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { NavController } from '@ionic/angular';
import { StorageService } from 'src/app/services/storage.service';
import { ComunitariaService } from 'src/app/services/comunitaria.service';

@Component({
  selector: 'app-transfiriendo',
  templateUrl: './transfiriendo.page.html',
  styleUrls: ['./transfiriendo.page.scss'],
})
export class TransfiriendoPage implements OnInit {
  public listo:boolean=false;
  private cuenta:string='';
  private comercio:number=-1;
  public cantidad:string='';
  public cantidadILLA:string='';
  public error:boolean=false;
  constructor(
    private comunitaria: ComunitariaService,
    public estado: StorageService,
    private route: ActivatedRoute,
    private navCtrl: NavController,
  ) { }

  ngOnInit() {
  }
  ionViewWillEnter(){
    this.listo=false;
    this.error=false;
    this.route.queryParams.subscribe(params => {
      if (params && params['idComercio']&& params['cuenta'] && params['cantidad']) {
        this.comercio = params['idComercio'];
        this.cuenta = params['cuenta'];
        this.cantidad = params['cantidad'];
        this.cantidadILLA=parseFloat(this.cantidad).toFixed(2);
      }
   });
   this.realizaPago();
  }
  async realizaPago(){
    try {
      // El servidor firma el pago con la clave custodiada del usuario.
      await this.comunitaria.pagar(this.comercio, parseFloat(this.cantidad));
      this.listo=true;
    } catch (error) {
      console.log('ha petao', error);
      this.error=true;
    }
  }
  salir(){
    this.navCtrl.navigateForward('/main/tiendas');
  }
}
