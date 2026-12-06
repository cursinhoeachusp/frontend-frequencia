-- Dias letivos de teste: segunda a sexta, nos dois turnos,
-- do começo do mês passado até daqui a 30 dias.
-- Rodar no Adminer (http://localhost:8080 > "Comando SQL"). Pode rodar de novo sem duplicar.
INSERT INTO atenadados.dias_letivos (data, turno, status)
SELECT d::date, t, 'normal'
FROM generate_series(
       date_trunc('month', now()) - interval '1 month',
       now() + interval '30 days',
       interval '1 day') AS d,
     unnest(array['vespertino', 'noturno']) AS t
WHERE extract(isodow FROM d) <= 5
ON CONFLICT (data, turno) DO NOTHING;
