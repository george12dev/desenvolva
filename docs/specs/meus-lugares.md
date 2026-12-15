# Meus lugares

> Status: feita · Data: 2026-12-15 · PR: #81

## Por quê
Ideia que George aprovou: escolher os lugares que pesam para você e ver primeiro os desafios desses lugares na escada. Antes, a escada sorteava entre todos.

## O que muda
- **Perfil:** "Seus lugares (opcional)": chips com os lugares do app (Rua e passeios, Lojas e serviços, Shows e festas, Academia e esporte...). Toque para marcar quantos quiser.
- **Escada de desafios:** entre os desafios que você ainda não fez, os dos seus lugares aparecem primeiro. Embaixo, uma linha diz quais lugares estão valendo e leva ao Perfil.
- Sem lugar marcado, tudo fica como antes.

## Regras
- Opcional. Não esconde nenhum desafio, só muda a ordem.
- Fica só no aparelho (localStorage), como o degrau da escada. Não vai para o servidor.
- Não muda XP, degraus nem a regra de subir.

## Fora de escopo
- Lugares fora dos contextos que o app já tem.
- Usar os lugares em outras partes (Hoje, trilhas, Kit).

## Pronto quando
- [x] Teste: com um lugar marcado, os desafios dele vêm primeiro entre os não feitos.
- [x] Teste: sem lugar marcado, a ordem é a mesma de antes.
- [x] Perfil marca e desmarca lugares; a escada mostra a linha com os lugares.
