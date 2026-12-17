/* Todas as trilhas, na ordem em que aparecem no Mapa. Trilha nova: crie o arquivo e adicione aqui. */
import type { Trail } from "../trails";
import { DESACELERAR_E_DORMIR } from "./desacelerar-e-dormir";
import { FALAR_EM_GRUPO } from "./falar-em-grupo";
import { OLHAR_LIVRE } from "./olhar-livre";
import { PUXAR_CONVERSA } from "./puxar-conversa";
import { SAIR_DA_CABECA } from "./sair-da-cabeca";
import { SAIR_DO_MODO_VIGIA } from "./sair-do-modo-vigia";
import { SER_MAIS_GENTIL_COMIGO } from "./ser-mais-gentil-comigo";

export const TRAILS: Trail[] = [PUXAR_CONVERSA, SAIR_DO_MODO_VIGIA, FALAR_EM_GRUPO, SER_MAIS_GENTIL_COMIGO, SAIR_DA_CABECA, DESACELERAR_E_DORMIR, OLHAR_LIVRE];
