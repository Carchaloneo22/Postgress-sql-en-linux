// Uncomment these imports to begin using these cool features!

import {DefaultCrudRepository, juggler} from '@loopback/repository';
import {GenericModel} from '../models';
import {inject, service} from '@loopback/core';
import {post, requestBody, response} from '@loopback/rest';
import {ConfiguracionSeguridad} from '../config/ConfiguracionSeguridad';
import {SQLConfig} from '../config/SQLConfig';

import * as ExcelJS from 'exceljs';
import {WhatsappservicecolctiService} from '../services';

// import {inject} from '@loopback/core';



type Contacto = {
  nombre: string;
  correo: string;
  numero_whatsapp: string;
};


export class AcolctiController {
   //Generacion de un repositorio generico para conectarme a la base de datos postgresql
    private genericRepository: DefaultCrudRepository <GenericModel, typeof GenericModel.prototype.id>;
    constructor(
      // inyectar el datasource de postgresacolcti
      @inject('datasources.postgresacolcti') dataSource:  juggler.DataSource,
      // llamar al sevicio de whatsapp
      @service(WhatsappservicecolctiService)
      public WhatsappService: WhatsappservicecolctiService,
    ) {
      //configuracion del genericRepository para que se conecte a la base de datos postgresql
      this.genericRepository = new DefaultCrudRepository<any,any>(
        GenericModel,
        dataSource
      );

    }











   //-------------------------------------- ACOLCTI ------------------------------------------------------------------------------------------------------


  //METODO POST QUE ME PERMITE LEER UN ARCHIVO EXCEL Y GUARDARLO EN LA BASE DE DATOS POSTGRESQL
  //TENER EN CUENTA QUE EL EXEL TIENE 3 COLUMNAS NOMBRE, CORREO, NUMERO_WHATSAPP
  @post('/leer-excel-acolcti')
  @response(200, {
    description: 'Datos guardados'
  })
  async leerExcelAcolcti(
    @requestBody({
      content: {
        'application/json': {
          schema: {
            type: 'object',
            properties: {
              filename: {type: 'string'}
            }
          }
        }
      }
    }) data: {filename: string}
  ): Promise<void> {
    const workbook = new ExcelJS.Workbook(); // Crear un nuevo libro de Excel
    await workbook.xlsx.readFile(data.filename); // Leer el archivo Excel
    const worksheet = workbook.getWorksheet(1); // Obtener la primera hoja de trabajo
    if (!worksheet) {
      throw new Error('Worksheet not found');
    }
    let lista_de_contactos: Contacto[] = []; // Crear una lista para almacenar los contactos

    // Recorrer las filas del archivo Excel
    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber > 1) { // Ignorar la primera fila (encabezados)
        let contacto: Contacto = { // Crear un objeto con los datos del contacto
          nombre: row.getCell(1).value as string,
          correo: (row.getCell(2).value as ExcelJS.CellHyperlinkValue).text, // Acceder a la propiedad 'text' del objeto
          numero_whatsapp: row.getCell(3).value as string
        };
        lista_de_contactos.push(contacto); // Agregar el contacto a la lista
      }
    });

    // Bucle para guardar los contactos en la base de datos
    for (let i = 0; i < lista_de_contactos.length; i++) {
      let sql = `SELECT fun_insertar_contacto('${lista_de_contactos[i].nombre}', '${lista_de_contactos[i].correo}', '${lista_de_contactos[i].numero_whatsapp}')`; // Consulta SQL para insertar un contacto
      try {
        await this.genericRepository.dataSource.execute(sql); // Ejecutar la consulta SQL
        console.log(`Contacto ${lista_de_contactos[i].nombre} guardado en la base de datos`); // Imprimir en la consola que el contacto fue guardado
      } catch (error) {
        console.error(`Error al guardar el contacto ${lista_de_contactos[i].nombre}:`, error); // Imprimir el error en la consola
      }
    }
  }


  //Metodo para enviar mensajes de cumpleaños a los contactos de la base de datos diariamente
  @post('/enviar-mensajes-acolcti')
  @response(200, {
    description: 'Mensajes enviados'
  })
  async acolcti(): Promise<void> {
    const urlWhatsapp = ConfiguracionSeguridad.urlWhatsappMensajeacolct1; // URL del servicio de WhatsApp
    const sql = SQLConfig.ObtenerContactoscolcti; // Consulta SQL para obtener los CONTACTOS COLCTI
    const result = await this.genericRepository.dataSource.execute(sql); // Ejecuta la consulta SQL
    const numeroContactos = result[0].fun_retornar_contactos.numero_de_contactos; // Obtiene el número de CONTACTOS COLCTI
    const lista_contactos = result[0].fun_retornar_contactos.contactos; // Obtener la lista de CONTACTOS COLCTI
    console.log(`Número de contactos colcti: ${numeroContactos}`); // Imprime en la consola el número de CONTACTOS COLCTI
    // Bucle para programar el envío de un mensaje a cada cumpleañero
    let total_enviados = 0;
    for (let i = 0; i < numeroContactos; i++) {
      // Programa el envío del mensaje después de i * 60000 ms (1 minuto por mensaje)
      setTimeout(async () => {
        let datosWhatsapp = {
          //message: `${lista_contactos[i].nombre_completo}     `, // Mensaje
          message: " ", // Mensaje
          number: "57"+lista_contactos[i].numero_de_celular_whatsapp, // Número
          urlMedia: 'V:/proyectos/whatsapp/acolcti/Archivos/Sin título-1.pdf'
        };
        console.log(datosWhatsapp);
        await this.WhatsappService.EnviarMensajeWhatsapp(datosWhatsapp, urlWhatsapp); // Envía el mensaje
        total_enviados++; // Incrementa el contador de mensajes enviados
        console.log(`Mensaje enviado a ${lista_contactos[i].nombre_completo}`); // Imprime en la consola que el mensaje fue enviado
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
