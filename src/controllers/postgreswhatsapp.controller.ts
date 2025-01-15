// Uncomment these imports to begin using these cool features!

import {inject, service} from '@loopback/core';
import {WhatsappApiService} from '../services';
import {ConfiguracionSeguridad} from '../config/ConfiguracionSeguridad';
import {get, getModelSchemaRef, post, requestBody, response} from '@loopback/rest';
import {DefaultCrudRepository, juggler} from '@loopback/repository';
import {GenericModel} from '../models';
import {SQLConfig} from '../config/SQLConfig';

// import {inject} from '@loopback/core';


export class PostgreswhatsappController {
  //Generacion de un repositorio generico para conectarme a la base de datos postgresql
  private genericRepository: DefaultCrudRepository <GenericModel, typeof GenericModel.prototype.id>;
  constructor(
    // inyectar el datasource de postgresql
    @inject('datasources.postgres') dataSource:  juggler.DataSource,
    // llamar al sevicio de whatsapp
    @service(WhatsappApiService)
    public WhatsappService: WhatsappApiService,
  ) {
    //configuracion del genericRepository para que se conecte a la base de datos postgresql
    this.genericRepository = new DefaultCrudRepository<any,any>(
      GenericModel,
      dataSource
    );

  }






  //metodo para mandar un mensaje de whatsapp
  // parametro de entrada: number, mensaje
  @post('/whatsappmsg')
  @response(200, {
    description: 'Mensaje enviado'
  })
  async sendMessage(
    @requestBody({
      content: {
        'application/json': {
          schema: {
            type: 'object',
            properties: {
              number: {type: 'string'},
              mensaje: {type: 'string'}
            }
          }
        }
      }
    }) data: {number: string, mensaje: string}
  ): Promise<any> {
    let datosWhatsapp = {
      message: data.mensaje,
      number: data.number
    }
    let urlWhatsapp = ConfiguracionSeguridad.urlWhatsappMensaje;
    this.WhatsappService.EnviarMensajeWhatsapp(datosWhatsapp,urlWhatsapp);

  }





 //METODO GET PARA OBTENER DATOS DE LA BASE DE DATOS POSTGRESQL CUMPLEANOS HOY
 @get('/ObtenerCumpleanosHoy')
 @response(200, {
   description: 'Obtener cumpleaños de hoy',
   content:{
     'application/json':{
       schema: getModelSchemaRef(GenericModel),
     },
   },
 })
 async obtenerContexto():Promise<object>{
   try{
     //const sql =SQLConfig.crearContexto;
     // EN ESTE CASO ESTA FUNCION RETORNA UN JSON DESDE POSTGRES
     const sql = SQLConfig.ObtenerCumpleanosHoy;
     const result = await this.genericRepository.dataSource.execute(sql);
     // FUN_CUMPLEANOS_HOY()  fun_cumpleanos_hoy()
     //result[0].fun_obtener_sedes
      return {
        "CODIGO": 200,
        "MENSAJE": "OK",
        "DATOS": result[0].fun_cumpleanos_hoy
      };




   }catch(error){
     return {
       "CODIGO": 500,
       "MENSAJE": "Error POSTGRES",
       "DATOS": error
     };
   }
 }



  //--------------------------------------------------------------------------------------------------------------------------------------------------
  // Método para mandar múltiples mensajes de WhatsApp
  @post('/send-multiple-messages')
  @response(200, {
    description: 'Mensajes enviados'
  })
  async sendMultipleMessages(
    @requestBody({
      content: {
        'application/json': {
          schema: {
            type: 'object',
            properties: {
              count: {type: 'number'}, // Número de mensajes a enviar
              number: {type: 'string'}, // Número de teléfono al que se enviarán los mensajes
              mensaje: {type: 'string'} // Contenido del mensaje
            },
            required: ['count', 'number', 'mensaje'] // Campos requeridos
          }
        }
      }
    }) data: {count: number, number: string, mensaje: string}
  ): Promise<void> {
    const {count, number, mensaje} = data; // Extrae los datos del cuerpo de la solicitud
    const urlWhatsapp = ConfiguracionSeguridad.urlWhatsappMensaje; // URL del servicio de WhatsApp

    // Bucle para programar el envío de cada mensaje
    for (let i = 0; i < count; i++) {
      // Programa el envío del mensaje después de i * 60000 ms (1 minuto por mensaje)
      setTimeout(async () => {
        let datosWhatsapp = {
          message: mensaje,
          number: number
        };
        await this.WhatsappService.EnviarMensajeWhatsapp(datosWhatsapp, urlWhatsapp); // Envía el mensaje
        console.log(`Mensaje ${i + 1} enviado`); // Imprime en la consola que el mensaje fue enviado
      }, i * 60000); // 60000 ms = 1 minuto

      // Bucle para imprimir el tiempo restante para el próximo mensaje cada segundo
      for (let j = 59; j >= 0; j--) {
        setTimeout(() => {
          console.log(`Faltan ${j} segundos para el próximo mensaje`); // Imprime el tiempo restante
        }, (i * 60000) + ((59 - j) * 1000)); // Calcula el tiempo para cada segundo
      }
    }
  }

  //Metodo para enviar mensajes de cumpleaños a los contactos de la base de datos diariamente
  @post('/send-birthday-messages')
  @response(200, {
    description: 'Mensajes enviados'
  })
  async sendBirthdayMessages(): Promise<void> {
    const urlWhatsapp = ConfiguracionSeguridad.urlWhatsappMensaje; // URL del servicio de WhatsApp
    const sql = SQLConfig.ObtenerCumpleanosHoy; // Consulta SQL para obtener los cumpleaños de hoy
    const result = await this.genericRepository.dataSource.execute(sql); // Ejecuta la consulta SQL
    const numerodeCumpleaneros = result[0].fun_cumpleanos_hoy.NUMERO_DE_CUMPLEANEROS; // Obtiene el número de cumpleañeros
    const lista_de_cumpleaneros = result[0].fun_cumpleanos_hoy.CUMPLEANEROS; // Obtener la lista de cumpleañeros
    console.log(`Número de cumpleañeros: ${numerodeCumpleaneros}`); // Imprime en la consola el número de cumpleañeros
    // Bucle para programar el envío de un mensaje a cada cumpleañero
    let total_enviados = 0;
    for (let i = 0; i < numerodeCumpleaneros; i++) {
      // Programa el envío del mensaje después de i * 60000 ms (1 minuto por mensaje)
      setTimeout(async () => {
        let datosWhatsapp = {
          message: `¡Feliz cumpleaños, ${lista_de_cumpleaneros[i].NOMBRE}! 🎉🎂`, // Mensaje de felicitación
          number: "57"+lista_de_cumpleaneros[i].NUMERO_CELULAR_WHATSAPP // Número
        };
        console.log(datosWhatsapp);
        await this.WhatsappService.EnviarMensajeWhatsapp(datosWhatsapp, urlWhatsapp); // Envía el mensaje
        total_enviados++; // Incrementa el contador de mensajes enviados
        console.log(`Mensaje de cumpleaños enviado a ${lista_de_cumpleaneros[i].NOMBRE}`); // Imprime en la consola que el mensaje fue enviado
        console.log("Numero de mensajes enviados: ", total_enviados);
      }, i * 60000); // 60000 ms = 1 minuto

      // Bucle para imprimir el tiempo restante para el próximo mensaje cada segundo
      for (let j = 59; j >= 0; j--) {
        setTimeout(() => {
          console.log(`Faltan ${j} segundos para el próximo mensaje`); // Imprime el tiempo restante
        }, (i * 60000) + ((59 - j) * 1000)); // Calcula el tiempo para cada segundo
      }

    }
    console.log(`Total de mensajes enviados: ${total_enviados}`); // Imprime en la consola el total de mensajes enviados
  }





























}
