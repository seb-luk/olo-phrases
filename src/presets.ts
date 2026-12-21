/** A catalogue as raw data, before the schema converts it. */
export interface CatalogueSource {
  readonly domain: string;
  readonly locale: string;
  readonly phrases: Readonly<Record<string, string | Readonly<Record<string, unknown>>>>;
}

/**
 * The phrases of the old Oloteo apps, in `en-GB` and `de-DE`: the texts of their messages and the terms they embed.
 * The code and the flavor of a message aren't phrases: they belong to `olo-message`. A plain literal, so that
 * bundlers drop it if it isn't used.
 *
 * @example
 * const phrases = createPhrases({ locales: AppLocale, catalogues: [...oloteoPhrases, ...appCatalogues] });
 */
export const oloteoPhrases: readonly CatalogueSource[] = [
  {
    domain: 'common',
    locale: 'en-GB',
    phrases: {
      content: {
        text: 'content',
        class: 'substantivum',
      },
      operation: {
        text: 'action',
        class: 'substantivum',
        forms: {
          nominativ: {
            singular: {
              neutrum: ['the', 'action'],
            },
            plural: {
              neutrum: ['the', 'actions'],
            },
          },
        },
      },
      request: {
        text: 'request',
        class: 'substantivum',
        forms: {
          nominativ: {
            singular: {
              neutrum: ['the', 'request'],
            },
            plural: {
              neutrum: ['the', 'requests'],
            },
          },
        },
      },
      update: {
        text: 'update',
        class: 'substantivum',
        forms: {
          nominativ: {
            singular: {
              neutrum: ['the', 'update'],
            },
            plural: {
              neutrum: ['the', 'updates'],
            },
          },
        },
      },
      badRequest:
        'Some parameters of your [request](common_request){.embed} do not match the specifications. Please check your entries.',
      bodyUnparsable:
        'The [content](common_content){.embed} of your [request](common_request){.embed} could not be read.',
      moved: 'Your [content](common_content){.embed} has been moved to a new location.',
      noChangesRequired: 'The desired [update](common_update){.embed} has already been made, so it was not made again.',
      noContent: 'No [content](common_content){.embed} is available for your [request](common_request){.embed}.',
      notAuthorized: 'You are not allowed to perform this [action](common_operation){.embed}.',
      notFound: 'The requested [content](common_content){.embed} is not available.',
      partialContent: 'The requested [content](common_content){.embed} is only partially available.',
      serverError: 'An error occurred while carrying out your [request](common_request){.embed}.',
      serviceUnavailable: 'Your [request](common_request){.embed} can’t be served right now.',
      substituted:
        'The requested [content](common_content){.embed} is missing and has been replaced by an equivalent piece of [content](common_content){.embed}.',
      success: 'Your [action](common_operation){.embed} was successful.',
      toManyRequests:
        'At the moment we are receiving too many [requests](common_request){.embed selector="plural"} from you.',
      toBigPayload: 'The payload of your [request](common_request){.embed} is too big for us to handle.',
    },
  },
  {
    domain: 'common',
    locale: 'de-DE',
    phrases: {
      content: {
        text: 'Inhalt',
        class: 'substantivum',
        forms: {
          nominativ: {
            singular: {
              masculinum: ['der', 'Inhalt'],
            },
            plural: {
              masculinum: ['die', 'Inhalte'],
            },
          },
          genitiv: {
            singular: {
              masculinum: ['des', 'Inhalts'],
            },
            plural: {
              masculinum: ['der', 'Inhalte'],
            },
          },
          dativ: {
            singular: {
              masculinum: ['dem', 'Inhalt'],
            },
            plural: {
              masculinum: ['den', 'Inhalten'],
            },
          },
          accusativ: {
            singular: {
              masculinum: ['den', 'Inhalt'],
            },
            plural: {
              masculinum: ['die', 'Inhalte'],
            },
          },
        },
      },
      operation: {
        text: 'Aktion',
        class: 'substantivum',
        forms: {
          nominativ: {
            singular: {
              femininum: ['die', 'Aktion'],
            },
            plural: {
              femininum: ['die', 'Aktionen'],
            },
          },
          genitiv: {
            singular: {
              femininum: ['der', 'Aktion'],
            },
            plural: {
              femininum: ['der', 'Aktionen'],
            },
          },
          dativ: {
            singular: {
              femininum: ['der', 'Aktion'],
            },
            plural: {
              femininum: ['den', 'Aktionen'],
            },
          },
          accusativ: {
            singular: {
              femininum: ['die', 'Aktion'],
            },
            plural: {
              femininum: ['die', 'Aktionen'],
            },
          },
        },
      },
      request: {
        text: 'Anfrage',
        class: 'substantivum',
        forms: {
          nominativ: {
            singular: {
              femininum: ['die', 'Anfrage'],
            },
            plural: {
              femininum: ['die', 'Anfragen'],
            },
          },
          genitiv: {
            singular: {
              femininum: ['der', 'Anfrage'],
            },
            plural: {
              femininum: ['der', 'Anfragen'],
            },
          },
          dativ: {
            singular: {
              femininum: ['der', 'Anfrage'],
            },
            plural: {
              femininum: ['den', 'Anfragen'],
            },
          },
          accusativ: {
            singular: {
              femininum: ['die', 'Anfrage'],
            },
            plural: {
              femininum: ['die', 'Anfragen'],
            },
          },
        },
      },
      update: {
        text: 'Änderung',
        class: 'substantivum',
        forms: {
          nominativ: {
            singular: {
              femininum: ['die', 'Änderung'],
            },
            plural: {
              femininum: ['die', 'Änderungen'],
            },
          },
          genitiv: {
            singular: {
              femininum: ['der', 'Änderung'],
            },
            plural: {
              femininum: ['der', 'Änderungen'],
            },
          },
          dativ: {
            singular: {
              femininum: ['der', 'Änderung'],
            },
            plural: {
              femininum: ['den', 'Änderungen'],
            },
          },
          accusativ: {
            singular: {
              femininum: ['die', 'Änderung'],
            },
            plural: {
              femininum: ['die', 'Änderungen'],
            },
          },
        },
      },
      badRequest:
        'Einige Parameter Ihrer [Anfrage](common_request){.embed selector="genitiv"} entsprechen nicht den Vorgaben. Bitte überprüfen Sie Ihre Eingaben.',
      bodyUnparsable:
        'Der [Inhalt](common_content){.embed} Ihrer [Anfrage](common_request){.embed selector="genitiv"} konnte nicht gelesen werden.',
      moved: 'Der gewünschte [Inhalt](common_content){.embed} wurde an einen neuen Ort verschoben.',
      noChangesRequired:
        'Die gewünschte [Änderung](common_update){.embed} ist bereits umgesetzt und wurde daher nicht erneut ausgeführt.',
      noContent:
        'Für Ihre [Anfrage](common_request){.embed selector="accusativ"} sind keine [Inhalte](common_content){.embed selector="plural"} vorhanden.',
      notAuthorized: 'Sie dürfen diese [Aktion](common_operation){.embed selector="accusativ"} nicht ausführen.',
      notFound: 'Der gewünschte [Inhalt](common_content){.embed} ist nicht vorhanden.',
      partialContent: 'Der gewünschte [Inhalt](common_content){.embed} ist nur teilweise vorhanden.',
      serverError:
        'Bei der Ausführung Ihrer [Anfrage](common_request){.embed selector="genitiv"} ist ein Fehler aufgetreten.',
      serviceUnavailable: 'Ihre [Anfrage](common_request){.embed} kann im Moment nicht bearbeitet werden.',
      substituted:
        'Der gewünschte [Inhalt](common_content){.embed} ist nicht vorhanden und wurde durch einen gleichwertigen [Inhalt](common_content){.embed selector="accusativ"} ersetzt.',
      success: 'Ihre [Aktion](common_operation){.embed} war erfolgreich.',
      toManyRequests:
        'Im Moment erhalten wir zu viele [Anfragen](common_request){.embed selector="accusativ plural"} von Ihnen.',
      toBigPayload:
        'Die Datenmenge Ihrer [Anfrage](common_request){.embed selector="genitiv"} ist zu groß für unsere Verarbeitung.',
    },
  },
  {
    domain: 'contentManagement',
    locale: 'en-GB',
    phrases: {
      'entity-identification': {
        text: 'technical metadata',
        class: 'substantivum',
      },
      'entity-metaData': {
        text: 'title and description',
        class: 'substantivum',
      },
      'entity-artifact': {
        text: 'cores',
        class: 'substantivum',
      },
      'entity-properties': {
        text: 'properties',
        class: 'substantivum',
      },
      'entity-relations': {
        text: 'relations',
        class: 'substantivum',
      },
      'entity-structures': {
        text: 'structure',
        class: 'substantivum',
      },
      'entity-exemplars': {
        text: 'exemplars',
        class: 'substantivum',
      },
      'entity-contents': {
        text: 'content',
        class: 'substantivum',
      },
      'entity-sources': {
        text: 'sources',
        class: 'substantivum',
      },
      'entity-aspects': {
        text: 'aspects',
        class: 'substantivum',
      },
      'entity-clients': {
        text: 'clients',
        class: 'substantivum',
      },
      badPayload:
        '[Part]{key=part} of the [content](common_content){.embed} of your [request](common_request){.embed} does not comply with the specifications.',
      dbError:
        'An error occurred while reading or saving the [content](common_content){.embed} of your [request](common_request){.embed}.',
      deleted: 'The requested [content](common_content){.embed} has been deleted.',
      found: 'The requested [content](common_content){.embed} is available.',
      idUnavailable: 'Some of the identifiers given are already in use.',
      illegalOperation: 'The requested [action](common_operation){.embed} is not allowed.',
      languageNotAvailable:
        'The requested [content](common_content){.embed} is not available in the requested language.',
      maxRecursions: 'The maximum number of recursions has been reached.',
      missingLanguage: 'The language of this [content](common_content){.embed} is missing.',
      namesUnavailable: 'Some of the names given are already in use.',
      partialContentSaved:
        'The [content](common_content){.embed} of your [request](common_request){.embed} was partially saved.',
      partNotSupported: 'Parts of the requested type are not supported.',
      referencedContentNotFound:
        'Some of the [content](common_content){.embed} linked to this part doesn’t exist: [links]{key=links}',
      requestTimeFuture: 'The time of your [request](common_request){.embed} is in the future.',
      requestTimeBeforeLastModification:
        'Some of the modified [content](common_content){.embed} has been modified more recently than the time of your [request](common_request){.embed}.',
      saved: 'The [content](common_content){.embed} of your [request](common_request){.embed} was saved.',
      wrongFiletype: 'The requested file format is not supported.',
      wrongPart:
        'The [content](common_content){.embed} you would like to edit here needs to be edited in [part]{key=part}.',
    },
  },
  {
    domain: 'contentManagement',
    locale: 'de-DE',
    phrases: {
      'entity-identification': {
        text: 'Technische Metadaten',
        class: 'substantivum',
      },
      'entity-metaData': {
        text: 'Titel und Beschreibungen',
        class: 'substantivum',
      },
      'entity-artifact': {
        text: 'Begriffskerne',
        class: 'substantivum',
      },
      'entity-properties': {
        text: 'Eigenschaften',
        class: 'substantivum',
      },
      'entity-relations': {
        text: 'Beziehungen',
        class: 'substantivum',
      },
      'entity-structures': {
        text: 'Strukturen',
        class: 'substantivum',
      },
      'entity-exemplars': {
        text: 'Exemplare',
        class: 'substantivum',
      },
      'entity-contents': {
        text: 'Inhalte',
        class: 'substantivum',
      },
      'entity-sources': {
        text: 'Quellen',
        class: 'substantivum',
      },
      'entity-aspects': {
        text: 'Aspekte',
        class: 'substantivum',
      },
      'entity-clients': {
        text: 'Nutzer',
        class: 'substantivum',
      },
      badPayload:
        '[Teil]{key=part} des [Inhalts](common_content){.embed selector="genitiv"} Ihrer [Anfrage](common_request){.embed selector="genitiv"} entspricht nicht den Vorgaben.',
      dbError:
        'Beim Speichern oder Lesen des [Inhalts](common_content){.embed selector="genitiv"} Ihrer [Anfrage](common_request){.embed selector="genitiv"} ist ein Fehler aufgetreten.',
      deleted: 'Der gewünschte [Inhalt](common_content){.embed} wurde gelöscht.',
      found: 'Der gewünschte [Inhalt](common_content){.embed} ist vorhanden.',
      idUnavailable: 'Einige der angegebenen Identifikatoren werden bereits verwendet.',
      illegalOperation: 'Die gewünschte [Aktion](common_operation){.embed} ist nicht erlaubt.',
      languageNotAvailable:
        'Der gewünschte [Inhalt](common_content){.embed} ist nicht in der gewünschten Sprache vorhanden.',
      maxRecursions: 'Die maximale Anzahl an Rekursionen wurde erreicht.',
      missingLanguage: 'Die Sprache dieses [Inhalts](common_content){.embed selector="genitiv"} fehlt.',
      namesUnavailable: 'Einige der angegebenen Identifikationsnamen werden bereits verwendet.',
      partialContentSaved:
        'Der [Inhalt](common_content){.embed} Ihrer [Anfrage](common_request){.embed selector="genitiv"} wurde teilweise gespeichert.',
      partNotSupported: 'Teile des gewünschten Typs werden nicht unterstützt.',
      referencedContentNotFound:
        'Einige der verlinkten [Inhalte](common_content){.embed selector="genitiv plural"} sind nicht vorhanden: [Links]{key=links}',
      requestTimeFuture:
        'Der Zeitpunkt Ihrer [Anfrage](common_request){.embed selector="genitiv"} liegt in der Zukunft.',
      requestTimeBeforeLastModification:
        'Einige der bearbeiteten [Inhalte](common_content){.embed selector="genitiv plural"} wurden bereits zu einem späteren Zeitpunkt bearbeitet.',
      saved:
        'Der [Inhalt](common_content){.embed} Ihrer [Anfrage](common_request){.embed selector="genitiv"} wurde gespeichert.',
      wrongFiletype: 'Das gewünschte Dateiformat wird nicht unterstützt.',
      wrongPart:
        'Der [Inhalt](common_content){.embed}, den Sie hier bearbeiten möchten, muss in [Teil]{key=part} bearbeitet werden.',
    },
  },
  {
    domain: 'frontend',
    locale: 'en-GB',
    phrases: {
      serverNotResponding:
        'The server is not responding to your [request](common_request){.embed}. Please try again later.',
    },
  },
  {
    domain: 'frontend',
    locale: 'de-DE',
    phrases: {
      serverNotResponding:
        'Der Server antwortet nicht auf Ihre [Anfrage](common_request){.embed selector="accusativ"}. Bitte versuchen Sie es später noch einmal.',
    },
  },
  {
    domain: 'search',
    locale: 'en-GB',
    phrases: {
      searchSuccess: 'Your search was carried out successfully.',
    },
  },
  {
    domain: 'search',
    locale: 'de-DE',
    phrases: {
      searchSuccess: 'Ihre Suche wurde erfolgreich ausgeführt.',
    },
  },
];
