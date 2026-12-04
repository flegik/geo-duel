-- Additive Color the Flag storage and shared-room integration.
-- The catalogue keeps the reference and starting colors on the server for scoring.
begin;

create table game.color_flag_catalog (
 id text primary key check (id ~ '^[A-Z]{2}$'),
 region text not null,
 reference text not null check (reference ~ '^#[0-9A-F]{6}$'),
 starts text[] not null check (cardinality(starts) >= 2)
);
-- CATALOGUE START
insert into game.color_flag_catalog(id,region,reference,starts) values
 ('AD','Europe','#10069F',array['#E58927','#DA588C','#10BFAF','#709433','#FFC867','#347ABE','#923939','#B4DBAB','#857B7A']),
 ('AE','Asia','#00843D',array['#9B48C4','#E58927','#DA588C','#293970','#FFC867','#5B376E','#347ABE','#923939','#B4DBAB','#857B7A']),
 ('AF','Asia','#FFFFFF',array['#9B48C4','#E58927','#DA588C','#10BFAF','#709433','#293970','#5B376E','#347ABE','#923939','#857B7A']),
 ('AG','North America','#CE1126',array['#9B48C4','#E58927','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('AL','Europe','#FF0000',array['#9B48C4','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('AM','Asia','#F2A800',array['#9B48C4','#DA588C','#10BFAF','#709433','#293970','#5B376E','#347ABE','#923939','#B4DBAB','#857B7A']),
 ('AO','Africa','#CC092F',array['#9B48C4','#E58927','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('AR','South America','#74ACDF',array['#9B48C4','#E58927','#DA588C','#709433','#293970','#FFC867','#5B376E','#923939','#B4DBAB']),
 ('AT','Europe','#C8102E',array['#9B48C4','#E58927','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('AU','Oceania','#012169',array['#E58927','#DA588C','#10BFAF','#709433','#FFC867','#347ABE','#923939','#B4DBAB','#857B7A']),
 ('AZ','Asia','#00B5E2',array['#9B48C4','#E58927','#DA588C','#709433','#293970','#FFC867','#5B376E','#923939','#B4DBAB','#857B7A']),
 ('BA','Europe','#002395',array['#E58927','#DA588C','#10BFAF','#709433','#FFC867','#923939','#B4DBAB','#857B7A']),
 ('BB','North America','#00267F',array['#E58927','#DA588C','#10BFAF','#709433','#FFC867','#923939','#B4DBAB','#857B7A']),
 ('BD','Asia','#006A4E',array['#9B48C4','#E58927','#DA588C','#10BFAF','#293970','#FFC867','#5B376E','#347ABE','#923939','#B4DBAB','#857B7A']),
 ('BE','Europe','#FDDA25',array['#9B48C4','#DA588C','#10BFAF','#709433','#293970','#5B376E','#347ABE','#923939','#857B7A']),
 ('BF','Africa','#009E49',array['#9B48C4','#E58927','#DA588C','#293970','#FFC867','#5B376E','#347ABE','#923939','#857B7A']),
 ('BG','Europe','#00966E',array['#9B48C4','#E58927','#DA588C','#293970','#FFC867','#5B376E','#347ABE','#923939','#857B7A']),
 ('BH','Asia','#DA291C',array['#9B48C4','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('BI','Africa','#43B02A',array['#9B48C4','#E58927','#DA588C','#293970','#FFC867','#5B376E','#347ABE','#923939','#857B7A']),
 ('BJ','Africa','#008751',array['#9B48C4','#E58927','#DA588C','#293970','#FFC867','#5B376E','#347ABE','#923939','#857B7A']),
 ('BN','Asia','#F7E017',array['#9B48C4','#DA588C','#10BFAF','#293970','#5B376E','#347ABE','#923939','#857B7A']),
 ('BO','South America','#D32011',array['#9B48C4','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('BR','South America','#009440',array['#9B48C4','#E58927','#DA588C','#293970','#FFC867','#5B376E','#347ABE','#923939','#857B7A']),
 ('BS','North America','#00778B',array['#9B48C4','#E58927','#DA588C','#709433','#FFC867','#5B376E','#923939','#B4DBAB','#857B7A']),
 ('BT','Asia','#FFCD00',array['#9B48C4','#DA588C','#10BFAF','#709433','#293970','#5B376E','#347ABE','#923939','#857B7A']),
 ('BW','Africa','#6DA9D2',array['#9B48C4','#E58927','#DA588C','#709433','#293970','#FFC867','#5B376E','#923939','#B4DBAB']),
 ('BY','Europe','#CE1720',array['#9B48C4','#E58927','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('BZ','North America','#171696',array['#E58927','#DA588C','#10BFAF','#709433','#FFC867','#347ABE','#923939','#B4DBAB','#857B7A']),
 ('CA','North America','#FF0000',array['#9B48C4','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('CD','Africa','#007FFF',array['#E58927','#DA588C','#10BFAF','#709433','#FFC867','#5B376E','#923939','#B4DBAB']),
 ('CF','Africa','#FFCE00',array['#9B48C4','#DA588C','#10BFAF','#709433','#293970','#5B376E','#347ABE','#923939','#857B7A']),
 ('CG','Africa','#009543',array['#9B48C4','#E58927','#DA588C','#293970','#FFC867','#5B376E','#347ABE','#923939','#857B7A']),
 ('CH','Europe','#FF0000',array['#9B48C4','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('CI','Africa','#F77F00',array['#9B48C4','#DA588C','#10BFAF','#709433','#293970','#5B376E','#347ABE','#923939','#B4DBAB','#857B7A']),
 ('CL','South America','#DA291C',array['#9B48C4','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('CM','Africa','#FCD116',array['#9B48C4','#DA588C','#10BFAF','#709433','#293970','#5B376E','#347ABE','#923939','#857B7A']),
 ('CN','Asia','#EE1C25',array['#9B48C4','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('CO','South America','#FFCD00',array['#9B48C4','#DA588C','#10BFAF','#709433','#293970','#5B376E','#347ABE','#923939','#857B7A']),
 ('CR','North America','#001489',array['#E58927','#DA588C','#10BFAF','#709433','#FFC867','#347ABE','#923939','#B4DBAB','#857B7A']),
 ('CU','North America','#002A8F',array['#E58927','#DA588C','#10BFAF','#709433','#FFC867','#923939','#B4DBAB','#857B7A']),
 ('CV','Africa','#003893',array['#E58927','#DA588C','#10BFAF','#709433','#FFC867','#923939','#B4DBAB','#857B7A']),
 ('CY','Europe','#FFFFFF',array['#9B48C4','#E58927','#DA588C','#10BFAF','#709433','#293970','#5B376E','#347ABE','#923939','#857B7A']),
 ('CZ','Europe','#11457E',array['#E58927','#DA588C','#10BFAF','#709433','#FFC867','#923939','#B4DBAB','#857B7A']),
 ('DE','Europe','#000000',array['#9B48C4','#E58927','#DA588C','#10BFAF','#709433','#FFC867','#347ABE','#923939','#B4DBAB','#857B7A']),
 ('DJ','Africa','#6AB2E7',array['#9B48C4','#E58927','#DA588C','#709433','#293970','#FFC867','#5B376E','#923939','#B4DBAB']),
 ('DK','Europe','#C8102E',array['#9B48C4','#E58927','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('DM','North America','#046A38',array['#9B48C4','#E58927','#DA588C','#10BFAF','#293970','#FFC867','#5B376E','#347ABE','#923939','#B4DBAB','#857B7A']),
 ('DO','North America','#002D62',array['#E58927','#DA588C','#10BFAF','#709433','#FFC867','#923939','#B4DBAB','#857B7A']),
 ('DZ','Africa','#006633',array['#9B48C4','#E58927','#DA588C','#10BFAF','#293970','#FFC867','#5B376E','#347ABE','#923939','#B4DBAB','#857B7A']),
 ('EC','South America','#FFDD00',array['#9B48C4','#DA588C','#10BFAF','#709433','#293970','#5B376E','#347ABE','#923939','#857B7A']),
 ('EE','Europe','#0072CE',array['#E58927','#DA588C','#10BFAF','#709433','#FFC867','#5B376E','#923939','#B4DBAB']),
 ('EG','Africa','#CE1126',array['#9B48C4','#E58927','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('ER','Africa','#E4002B',array['#9B48C4','#E58927','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('ES','Europe','#AD1519',array['#9B48C4','#E58927','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('ET','Africa','#078930',array['#9B48C4','#E58927','#DA588C','#293970','#FFC867','#5B376E','#347ABE','#923939','#857B7A']),
 ('FI','Europe','#002F6C',array['#E58927','#DA588C','#10BFAF','#709433','#FFC867','#923939','#B4DBAB','#857B7A']),
 ('FJ','Oceania','#62B5E5',array['#9B48C4','#E58927','#DA588C','#709433','#293970','#FFC867','#5B376E','#923939','#B4DBAB','#857B7A']),
 ('FM','Oceania','#75B2DD',array['#9B48C4','#E58927','#DA588C','#709433','#293970','#FFC867','#5B376E','#923939','#B4DBAB']),
 ('FR','Europe','#002654',array['#9B48C4','#E58927','#DA588C','#10BFAF','#709433','#FFC867','#923939','#B4DBAB','#857B7A']),
 ('GA','Africa','#009E60',array['#9B48C4','#E58927','#DA588C','#293970','#FFC867','#5B376E','#347ABE','#923939','#857B7A']),
 ('GB','Europe','#C8102E',array['#9B48C4','#E58927','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('GD','North America','#CE1126',array['#9B48C4','#E58927','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('GE','Asia','#FF0000',array['#9B48C4','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('GH','Africa','#006B3F',array['#9B48C4','#E58927','#DA588C','#10BFAF','#293970','#FFC867','#5B376E','#347ABE','#923939','#B4DBAB','#857B7A']),
 ('GM','Africa','#CE1126',array['#9B48C4','#E58927','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('GN','Africa','#FCD116',array['#9B48C4','#DA588C','#10BFAF','#709433','#293970','#5B376E','#347ABE','#923939','#857B7A']),
 ('GQ','Africa','#3E9A00',array['#9B48C4','#E58927','#DA588C','#293970','#FFC867','#5B376E','#347ABE','#923939','#857B7A']),
 ('GR','Europe','#0D5EAF',array['#E58927','#DA588C','#10BFAF','#709433','#FFC867','#923939','#B4DBAB']),
 ('GT','North America','#4997D0',array['#9B48C4','#E58927','#DA588C','#709433','#293970','#FFC867','#5B376E','#923939','#B4DBAB']),
 ('GW','Africa','#CE1126',array['#9B48C4','#E58927','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('GY','South America','#2A936A',array['#9B48C4','#E58927','#DA588C','#293970','#FFC867','#5B376E','#347ABE','#923939','#857B7A']),
 ('HN','North America','#00BCE4',array['#9B48C4','#E58927','#DA588C','#709433','#293970','#FFC867','#5B376E','#923939','#B4DBAB','#857B7A']),
 ('HR','Europe','#171796',array['#E58927','#DA588C','#10BFAF','#709433','#FFC867','#347ABE','#923939','#B4DBAB','#857B7A']),
 ('HT','North America','#00209F',array['#E58927','#DA588C','#10BFAF','#709433','#FFC867','#923939','#B4DBAB','#857B7A']),
 ('HU','Europe','#477050',array['#9B48C4','#E58927','#DA588C','#293970','#FFC867','#5B376E','#347ABE','#923939','#B4DBAB']),
 ('ID','Asia','#FF0000',array['#9B48C4','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('IE','Europe','#169B62',array['#9B48C4','#E58927','#DA588C','#293970','#FFC867','#5B376E','#347ABE','#923939','#857B7A']),
 ('IL','Asia','#0038B8',array['#E58927','#DA588C','#10BFAF','#709433','#FFC867','#923939','#B4DBAB','#857B7A']),
 ('IN','Asia','#FF6820',array['#9B48C4','#DA588C','#10BFAF','#709433','#293970','#5B376E','#347ABE','#923939','#B4DBAB']),
 ('IQ','Asia','#CD1125',array['#9B48C4','#E58927','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('IR','Asia','#239F40',array['#9B48C4','#E58927','#DA588C','#293970','#FFC867','#5B376E','#347ABE','#923939','#857B7A']),
 ('IS','Europe','#02529C',array['#E58927','#DA588C','#10BFAF','#709433','#FFC867','#923939','#B4DBAB']),
 ('IT','Europe','#009246',array['#9B48C4','#E58927','#DA588C','#293970','#FFC867','#5B376E','#347ABE','#923939','#857B7A']),
 ('JM','North America','#FFB81C',array['#9B48C4','#DA588C','#10BFAF','#709433','#293970','#5B376E','#347ABE','#923939','#B4DBAB','#857B7A']),
 ('JO','Asia','#007A3D',array['#9B48C4','#E58927','#DA588C','#293970','#FFC867','#5B376E','#347ABE','#923939','#B4DBAB','#857B7A']),
 ('JP','Asia','#BC002D',array['#9B48C4','#E58927','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('KE','Africa','#BB0000',array['#9B48C4','#E58927','#DA588C','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('KG','Asia','#FF0000',array['#9B48C4','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('KH','Asia','#032EA1',array['#E58927','#DA588C','#10BFAF','#709433','#FFC867','#923939','#B4DBAB','#857B7A']),
 ('KI','Oceania','#C81010',array['#9B48C4','#E58927','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('KM','Africa','#FFD100',array['#9B48C4','#DA588C','#10BFAF','#709433','#293970','#5B376E','#347ABE','#923939','#857B7A']),
 ('KN','North America','#000000',array['#9B48C4','#E58927','#DA588C','#10BFAF','#709433','#FFC867','#347ABE','#923939','#B4DBAB','#857B7A']),
 ('KP','Asia','#EC1D25',array['#9B48C4','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('KR','Asia','#FFFFFF',array['#9B48C4','#E58927','#DA588C','#10BFAF','#709433','#293970','#5B376E','#347ABE','#923939','#857B7A']),
 ('KW','Asia','#007A3D',array['#9B48C4','#E58927','#DA588C','#293970','#FFC867','#5B376E','#347ABE','#923939','#B4DBAB','#857B7A']),
 ('KZ','Asia','#00ABC2',array['#9B48C4','#E58927','#DA588C','#709433','#293970','#FFC867','#5B376E','#923939','#B4DBAB','#857B7A']),
 ('LA','Asia','#CE1126',array['#9B48C4','#E58927','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('LB','Asia','#D31624',array['#9B48C4','#E58927','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('LC','North America','#66CCFF',array['#9B48C4','#E58927','#DA588C','#709433','#293970','#FFC867','#5B376E','#923939','#B4DBAB','#857B7A']),
 ('LI','Europe','#CE1126',array['#9B48C4','#E58927','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('LK','Asia','#FFBE29',array['#9B48C4','#DA588C','#10BFAF','#709433','#293970','#5B376E','#347ABE','#923939','#B4DBAB','#857B7A']),
 ('LR','Africa','#BF0A30',array['#9B48C4','#E58927','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('LS','Africa','#009A44',array['#9B48C4','#E58927','#DA588C','#293970','#FFC867','#5B376E','#347ABE','#923939','#857B7A']),
 ('LT','Europe','#FDB913',array['#9B48C4','#DA588C','#10BFAF','#709433','#293970','#5B376E','#347ABE','#923939','#B4DBAB','#857B7A']),
 ('LU','Europe','#00A1DE',array['#9B48C4','#E58927','#DA588C','#709433','#293970','#FFC867','#5B376E','#923939','#B4DBAB']),
 ('LV','Europe','#9D2235',array['#9B48C4','#E58927','#10BFAF','#709433','#293970','#FFC867','#347ABE','#B4DBAB']),
 ('LY','Africa','#000000',array['#9B48C4','#E58927','#DA588C','#10BFAF','#709433','#FFC867','#347ABE','#923939','#B4DBAB','#857B7A']),
 ('MA','Africa','#C1272D',array['#9B48C4','#E58927','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('MC','Europe','#CE1126',array['#9B48C4','#E58927','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('MD','Europe','#0046AE',array['#E58927','#DA588C','#10BFAF','#709433','#FFC867','#923939','#B4DBAB','#857B7A']),
 ('ME','Europe','#E30000',array['#9B48C4','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('MG','Africa','#FC3D32',array['#9B48C4','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('MH','Oceania','#003893',array['#E58927','#DA588C','#10BFAF','#709433','#FFC867','#923939','#B4DBAB','#857B7A']),
 ('MK','Europe','#D82126',array['#9B48C4','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('ML','Africa','#14B53A',array['#9B48C4','#E58927','#DA588C','#293970','#FFC867','#5B376E','#347ABE','#923939','#857B7A']),
 ('MM','Asia','#FECB00',array['#9B48C4','#DA588C','#10BFAF','#709433','#293970','#5B376E','#347ABE','#923939','#857B7A']),
 ('MN','Asia','#DA2031',array['#9B48C4','#E58927','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('MR','Africa','#00A95C',array['#9B48C4','#E58927','#DA588C','#293970','#FFC867','#5B376E','#347ABE','#923939','#857B7A']),
 ('MT','Europe','#CF142B',array['#9B48C4','#E58927','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('MU','Africa','#1A206D',array['#E58927','#DA588C','#10BFAF','#709433','#FFC867','#347ABE','#923939','#B4DBAB','#857B7A']),
 ('MV','Asia','#D21034',array['#9B48C4','#E58927','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('MW','Africa','#CE1126',array['#9B48C4','#E58927','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('MX','North America','#006847',array['#9B48C4','#E58927','#DA588C','#10BFAF','#293970','#FFC867','#5B376E','#347ABE','#923939','#B4DBAB','#857B7A']),
 ('MY','Asia','#CC0000',array['#9B48C4','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('MZ','Africa','#007168',array['#9B48C4','#E58927','#DA588C','#293970','#FFC867','#5B376E','#923939','#B4DBAB','#857B7A']),
 ('NA','Africa','#009543',array['#9B48C4','#E58927','#DA588C','#293970','#FFC867','#5B376E','#347ABE','#923939','#857B7A']),
 ('NE','Africa','#E05206',array['#9B48C4','#DA588C','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('NG','Africa','#008751',array['#9B48C4','#E58927','#DA588C','#293970','#FFC867','#5B376E','#347ABE','#923939','#857B7A']),
 ('NI','North America','#0067C6',array['#E58927','#DA588C','#10BFAF','#709433','#FFC867','#923939','#B4DBAB']),
 ('NL','Europe','#21468B',array['#E58927','#DA588C','#10BFAF','#709433','#FFC867','#923939','#B4DBAB','#857B7A']),
 ('NO','Europe','#BA0C2F',array['#9B48C4','#E58927','#10BFAF','#709433','#293970','#FFC867','#347ABE','#B4DBAB']),
 ('NP','Asia','#DC143C',array['#9B48C4','#E58927','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('NR','Oceania','#012169',array['#E58927','#DA588C','#10BFAF','#709433','#FFC867','#347ABE','#923939','#B4DBAB','#857B7A']),
 ('NZ','Oceania','#012169',array['#E58927','#DA588C','#10BFAF','#709433','#FFC867','#347ABE','#923939','#B4DBAB','#857B7A']),
 ('OM','Asia','#DF1A23',array['#9B48C4','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('PA','North America','#DA121A',array['#9B48C4','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('PE','South America','#D91023',array['#9B48C4','#E58927','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('PG','Oceania','#000000',array['#9B48C4','#E58927','#DA588C','#10BFAF','#709433','#FFC867','#347ABE','#923939','#B4DBAB','#857B7A']),
 ('PH','Asia','#0038A8',array['#E58927','#DA588C','#10BFAF','#709433','#FFC867','#923939','#B4DBAB','#857B7A']),
 ('PK','Asia','#01411C',array['#9B48C4','#E58927','#DA588C','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#923939','#B4DBAB','#857B7A']),
 ('PL','Europe','#DC143C',array['#9B48C4','#E58927','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('PS','Asia','#009639',array['#9B48C4','#E58927','#DA588C','#293970','#FFC867','#5B376E','#347ABE','#923939','#857B7A']),
 ('PT','Europe','#FF0000',array['#9B48C4','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('PW','Oceania','#0099FF',array['#9B48C4','#E58927','#DA588C','#10BFAF','#709433','#293970','#FFC867','#5B376E','#923939','#B4DBAB']),
 ('PY','South America','#D52B1E',array['#9B48C4','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('QA','Asia','#8A1538',array['#E58927','#10BFAF','#709433','#293970','#FFC867','#347ABE','#B4DBAB']),
 ('RO','Europe','#FCD116',array['#9B48C4','#DA588C','#10BFAF','#709433','#293970','#5B376E','#347ABE','#923939','#857B7A']),
 ('RS','Europe','#0C4076',array['#E58927','#DA588C','#10BFAF','#709433','#FFC867','#923939','#B4DBAB','#857B7A']),
 ('RU','Europe','#0039A6',array['#E58927','#DA588C','#10BFAF','#709433','#FFC867','#923939','#B4DBAB','#857B7A']),
 ('RW','Africa','#00A3E0',array['#9B48C4','#E58927','#DA588C','#709433','#293970','#FFC867','#5B376E','#923939','#B4DBAB']),
 ('SA','Asia','#005430',array['#9B48C4','#E58927','#DA588C','#10BFAF','#293970','#FFC867','#5B376E','#347ABE','#923939','#B4DBAB','#857B7A']),
 ('SB','Oceania','#215B33',array['#9B48C4','#E58927','#DA588C','#10BFAF','#293970','#FFC867','#5B376E','#347ABE','#923939','#B4DBAB','#857B7A']),
 ('SC','Africa','#D22730',array['#9B48C4','#E58927','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('SD','Africa','#D21034',array['#9B48C4','#E58927','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('SE','Europe','#005293',array['#E58927','#DA588C','#10BFAF','#709433','#FFC867','#923939','#B4DBAB']),
 ('SG','Asia','#ED2939',array['#9B48C4','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('SI','Europe','#0000FF',array['#E58927','#DA588C','#10BFAF','#709433','#FFC867','#923939','#B4DBAB','#857B7A']),
 ('SK','Europe','#EE1C25',array['#9B48C4','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('SL','Africa','#1EB53A',array['#9B48C4','#E58927','#DA588C','#293970','#FFC867','#5B376E','#347ABE','#923939','#857B7A']),
 ('SM','Europe','#5EB6E4',array['#9B48C4','#E58927','#DA588C','#709433','#293970','#FFC867','#5B376E','#923939','#B4DBAB','#857B7A']),
 ('SN','Africa','#00853F',array['#9B48C4','#E58927','#DA588C','#293970','#FFC867','#5B376E','#347ABE','#923939','#B4DBAB','#857B7A']),
 ('SO','Africa','#418FDE',array['#9B48C4','#E58927','#DA588C','#10BFAF','#709433','#293970','#FFC867','#5B376E','#923939','#B4DBAB']),
 ('SR','South America','#377E3F',array['#9B48C4','#E58927','#DA588C','#293970','#FFC867','#5B376E','#347ABE','#923939','#B4DBAB']),
 ('SS','Africa','#00914C',array['#9B48C4','#E58927','#DA588C','#293970','#FFC867','#5B376E','#347ABE','#923939','#857B7A']),
 ('ST','Africa','#009739',array['#9B48C4','#E58927','#DA588C','#293970','#FFC867','#5B376E','#347ABE','#923939','#857B7A']),
 ('SV','North America','#0047AB',array['#E58927','#DA588C','#10BFAF','#709433','#FFC867','#923939','#B4DBAB','#857B7A']),
 ('SY','Asia','#007A3D',array['#9B48C4','#E58927','#DA588C','#293970','#FFC867','#5B376E','#347ABE','#923939','#B4DBAB','#857B7A']),
 ('SZ','Africa','#3E5EB9',array['#E58927','#DA588C','#10BFAF','#709433','#FFC867','#923939','#B4DBAB']),
 ('TD','Africa','#002664',array['#E58927','#DA588C','#10BFAF','#709433','#FFC867','#923939','#B4DBAB','#857B7A']),
 ('TG','Africa','#006A4E',array['#9B48C4','#E58927','#DA588C','#10BFAF','#293970','#FFC867','#5B376E','#347ABE','#923939','#B4DBAB','#857B7A']),
 ('TH','Asia','#F4F5F8',array['#9B48C4','#E58927','#DA588C','#10BFAF','#709433','#293970','#5B376E','#347ABE','#923939','#857B7A']),
 ('TJ','Asia','#006600',array['#9B48C4','#E58927','#DA588C','#10BFAF','#293970','#FFC867','#5B376E','#347ABE','#923939','#B4DBAB','#857B7A']),
 ('TL','Asia','#DA291C',array['#9B48C4','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('TM','Asia','#00843D',array['#9B48C4','#E58927','#DA588C','#293970','#FFC867','#5B376E','#347ABE','#923939','#B4DBAB','#857B7A']),
 ('TN','Africa','#E70013',array['#9B48C4','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('TO','Oceania','#C10000',array['#9B48C4','#E58927','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('TR','Asia','#E30A17',array['#9B48C4','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('TT','North America','#DA1A35',array['#9B48C4','#E58927','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('TV','Oceania','#009CDE',array['#9B48C4','#E58927','#DA588C','#709433','#293970','#FFC867','#5B376E','#923939','#B4DBAB']),
 ('TZ','Africa','#000000',array['#9B48C4','#E58927','#DA588C','#10BFAF','#709433','#FFC867','#347ABE','#923939','#B4DBAB','#857B7A']),
 ('UA','Europe','#005BBB',array['#E58927','#DA588C','#10BFAF','#709433','#FFC867','#923939','#B4DBAB']),
 ('UG','Africa','#FCDC04',array['#9B48C4','#DA588C','#10BFAF','#709433','#293970','#5B376E','#347ABE','#923939','#857B7A']),
 ('US','North America','#B31942',array['#E58927','#10BFAF','#709433','#293970','#FFC867','#347ABE','#B4DBAB']),
 ('UY','South America','#0038A8',array['#E58927','#DA588C','#10BFAF','#709433','#FFC867','#923939','#B4DBAB','#857B7A']),
 ('UZ','Asia','#3081F7',array['#E58927','#DA588C','#10BFAF','#709433','#FFC867','#5B376E','#923939','#B4DBAB']),
 ('VA','Europe','#FFF200',array['#9B48C4','#E58927','#DA588C','#10BFAF','#709433','#293970','#5B376E','#347ABE','#923939','#857B7A']),
 ('VC','North America','#FCD022',array['#9B48C4','#DA588C','#10BFAF','#709433','#293970','#5B376E','#347ABE','#923939','#857B7A']),
 ('VE','South America','#FFCC00',array['#9B48C4','#DA588C','#10BFAF','#709433','#293970','#5B376E','#347ABE','#923939','#857B7A']),
 ('VN','Asia','#FF0000',array['#9B48C4','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('VU','Oceania','#D21034',array['#9B48C4','#E58927','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('WS','Oceania','#CE1126',array['#9B48C4','#E58927','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('YE','Asia','#CE1126',array['#9B48C4','#E58927','#10BFAF','#709433','#293970','#FFC867','#5B376E','#347ABE','#B4DBAB']),
 ('ZA','Africa','#007749',array['#9B48C4','#E58927','#DA588C','#293970','#FFC867','#5B376E','#347ABE','#923939','#B4DBAB','#857B7A']),
 ('ZM','Africa','#198A00',array['#9B48C4','#E58927','#DA588C','#293970','#FFC867','#5B376E','#347ABE','#923939','#B4DBAB','#857B7A']),
 ('ZW','Africa','#006400',array['#9B48C4','#E58927','#DA588C','#10BFAF','#293970','#FFC867','#5B376E','#347ABE','#923939','#B4DBAB','#857B7A']);
-- CATALOGUE END

create table game.color_flag_rooms (
 room_id uuid primary key references game.rooms(id) on delete cascade,
 flag_count integer not null check (flag_count between 5 and 20)
);
create table game.color_flag_puzzles (
 room_id uuid not null references game.color_flag_rooms(room_id) on delete cascade,
 position integer not null check (position between 0 and 19),
 flag_id text not null references game.color_flag_catalog(id),
 reference text not null check (reference ~ '^#[0-9A-F]{6}$'),
 start_hex text not null check (start_hex ~ '^#[0-9A-F]{6}$' and start_hex<>reference),
 primary key (room_id, position),
 unique (room_id, flag_id)
);
create table game.color_flag_answers (
 room_id uuid not null,
 profile_id uuid not null,
 position integer not null,
 hex text not null check (hex ~ '^#[0-9A-F]{6}$'),
 points numeric(4,2) not null check (points between 0 and 20),
 primary key (room_id, profile_id, position),
 foreign key (room_id, position) references game.color_flag_puzzles(room_id, position) on delete cascade,
 foreign key (room_id, profile_id) references game.participants(room_id, profile_id) on delete cascade
);

alter table game.color_flag_catalog enable row level security;
alter table game.color_flag_rooms enable row level security;
alter table game.color_flag_puzzles enable row level security;
alter table game.color_flag_answers enable row level security;
revoke all on game.color_flag_catalog, game.color_flag_rooms, game.color_flag_puzzles,
 game.color_flag_answers from public, anon, authenticated;

-- CIEDE2000 standard viewing weights and D65 sRGB, matching src/colorScoring.ts.
create function game.color_linear(channel integer) returns double precision
language sql immutable strict security invoker set search_path='' as $$
 select case when channel <= 10 then channel / 3294.6::double precision
 else power((channel / 255.0::double precision + 0.055) / 1.055, 2.4) end
$$;

create function game.color_lab_curve(x double precision) returns double precision
language sql immutable strict security invoker set search_path='' as $$
 select case when x > 216.0/24389 then cbrt(x) else (24389.0/27*x + 16)/116 end
$$;

create function game.color_lab(hex text) returns double precision[]
language sql immutable strict security invoker set search_path='' as $$
 with bytes as (select decode(substr(hex,2),'hex') b),
 rgb as (select game.color_linear(get_byte(b,0)) r,
  game.color_linear(get_byte(b,1)) g, game.color_linear(get_byte(b,2)) b from bytes),
 xyz as (select game.color_lab_curve((0.4124564*r + 0.3575761*g + 0.1804375*b)/0.95047) x,
  game.color_lab_curve(0.2126729*r + 0.7151522*g + 0.0721750*b) y,
  game.color_lab_curve((0.0193339*r + 0.1191920*g + 0.9503041*b)/1.08883) z from rgb)
 select array[116*y-16, 500*(x-y), 200*(y-z)] from xyz
$$;

create function game.color_chroma_ratio(c double precision) returns double precision
language sql immutable strict security invoker set search_path='' as $$
 select sqrt(power(c,7)/(power(c,7)+power(25.0::double precision,7)))
$$;

create function game.color_delta_e(lab1 double precision[], lab2 double precision[]) returns double precision
language plpgsql immutable strict security invoker set search_path='' as $$
declare
 c_mean double precision := (sqrt(lab1[2]^2+lab1[3]^2)+sqrt(lab2[2]^2+lab2[3]^2))/2;
 g double precision := 0.5*(1-game.color_chroma_ratio(c_mean));
 a1 double precision := lab1[2]*(1+g);
 a2 double precision := lab2[2]*(1+g);
 c1 double precision := sqrt(a1^2+lab1[3]^2);
 c2 double precision := sqrt(a2^2+lab2[3]^2);
 h1 double precision := degrees(atan2(lab1[3],a1));
 h2 double precision := degrees(atan2(lab2[3],a2));
 l_mean double precision := (lab1[1]+lab2[1])/2;
 cp_mean double precision := (c1+c2)/2;
 h_mean double precision;
 dh double precision;
 t double precision;
 s_l double precision := 1+0.015*(l_mean-50)^2/sqrt(20+(l_mean-50)^2);
 s_c double precision := 1+0.045*cp_mean;
 s_h double precision;
 r_t double precision;
 dl double precision := (lab2[1]-lab1[1])/s_l;
 dc double precision := (c2-c1)/s_c;
 dh_scaled double precision;
begin
 if h1<0 then h1:=h1+360; end if;
 if h2<0 then h2:=h2+360; end if;
 if c1*c2=0 then
  dh:=0;
  h_mean:=h1+h2;
 else
  dh:=h2-h1;
  if dh>180 then dh:=dh-360; end if;
  if dh< -180 then dh:=dh+360; end if;
  h_mean:=(h1+h2)/2;
  if abs(h1-h2)>180 then h_mean:=h_mean+case when h_mean<180 then 180 else -180 end; end if;
 end if;
 t:=1-0.17*cos(radians(h_mean-30))+0.24*cos(radians(2*h_mean))
  +0.32*cos(radians(3*h_mean+6))-0.20*cos(radians(4*h_mean-63));
 s_h:=1+0.015*cp_mean*t;
 r_t:=-2*game.color_chroma_ratio(cp_mean)*sin(radians(60*exp(-power((h_mean-275)/25,2))));
 dh_scaled:=2*sqrt(c1*c2)*sin(radians(dh/2))/s_h;
 return sqrt(greatest(0,dl^2+dc^2+dh_scaled^2+r_t*dc*dh_scaled));
end
$$;

create function game.color_flag_score(guess text, reference text) returns numeric
language sql immutable strict security invoker set search_path='' as $$
 select case when upper(guess)=upper(reference) then 20::numeric else
  least(19.99, greatest(0, round((20-game.color_delta_e(game.color_lab(guess),game.color_lab(reference))/2)::numeric,2))) end
$$;

create function game.color_flag_snapshot(ro game.rooms, pa game.participants) returns jsonb
language plpgsql stable security invoker set search_path='' as $$
declare
 total integer;
 game_state jsonb;
 puzzle game.color_flag_puzzles;
 answer game.color_flag_answers;
begin
 select flag_count into strict total from game.color_flag_rooms where room_id=ro.id;
 game_state:=jsonb_build_object('count',total);
 if ro.status='playing' and not pa.finished then
  select * into strict puzzle from game.color_flag_puzzles where room_id=ro.id and position=pa.cursor;
  game_state:=game_state||jsonb_build_object('puzzle',jsonb_build_object('id',puzzle.flag_id,'start',puzzle.start_hex));
  select * into answer from game.color_flag_answers where room_id=ro.id and position=pa.cursor and profile_id=pa.profile_id;
  if found then
   game_state:=game_state||jsonb_build_object('feedback',jsonb_build_object(
    'reference',puzzle.reference,'guess',answer.hex,'points',answer.points));
  end if;
 elsif ro.status='completed' then
  game_state:=game_state||jsonb_build_object('result',jsonb_build_object(
   'players',(select jsonb_agg(jsonb_build_object('id',scores.profile_id,'nickname',scores.nickname,
    'average',scores.points/total,'total',scores.points*5/total) order by scores.profile_id)
    from (select a.profile_id,pr.nickname,sum(a.points) points from game.color_flag_answers a
     join game.profiles pr on pr.id=a.profile_id where a.room_id=ro.id group by a.profile_id,pr.nickname) scores),
   'turns',(select jsonb_agg(jsonb_build_object('id',p.flag_id,'start',p.start_hex,
    'answers',(select jsonb_agg(jsonb_build_object('playerId',a.profile_id,
     'reference',p.reference,'guess',a.hex,'points',a.points) order by a.profile_id)
     from game.color_flag_answers a where a.room_id=p.room_id and a.position=p.position)) order by p.position)
    from game.color_flag_puzzles p where p.room_id=ro.id)));
 end if;
 return jsonb_build_object('id',ro.id,'code',ro.code,'host',ro.host,'status',ro.status,'perCategory',ro.per_category,
  'categories',ro.categories,'configRevision',ro.config_revision,'total',total,
  'revision',(select version from public.duel_events where room_id=ro.id),
  'cursor',pa.cursor,'finished',pa.finished,'rematchId',ro.rematch_id,'points',0,'colorFlag',game_state,
  'players',(select jsonb_agg(jsonb_build_object('id',p.profile_id,'nickname',pr.nickname,
   'ready',p.ready,'finished',p.finished,'progress',(select count(*) from game.color_flag_answers a
    where a.room_id=p.room_id and a.profile_id=p.profile_id)) order by p.profile_id)
   from game.participants p join game.profiles pr on pr.id=p.profile_id where p.room_id=ro.id));
end
$$;

-- Called after the shared gateway has authenticated membership and locked the room.
create function game.play_color_flag(action text, payload jsonb, ro game.rooms, pa game.participants) returns jsonb
language plpgsql volatile security invoker set search_path='' as $$
declare
 total integer;
 asked integer;
 guess text;
 reference_hex text;
begin
 select flag_count into strict total from game.color_flag_rooms where room_id=ro.id;
 if action='start' then
  if ro.host<>pa.profile_id then raise exception 'Nur der Host kann das Duell starten.'; end if;
  if ro.status='playing' then return game.snapshot(ro.id,pa.profile_id); end if;
  if ro.status<>'waiting' or (select count(*) from game.participants where room_id=ro.id and ready)<>2 then
   raise exception 'Beide Spieler müssen bereit sein.';
  end if;
  with regional as (
   select f.*,row_number() over(partition by f.region order by random()) region_position
   from game.color_flag_catalog f
   where not exists(select 1 from game.color_flag_puzzles p where p.room_id=ro.previous_id and p.flag_id=f.id)
  ), shuffled as (
   select f.*,row_number() over(order by region_position,random())-1 position from regional f
  )
  insert into game.color_flag_puzzles(room_id,position,flag_id,reference,start_hex)
   select ro.id,f.position,f.id,f.reference,f.starts[1+floor(random()*cardinality(f.starts))::int]
   from shuffled f where f.position<total;
  if (select count(*) from game.color_flag_puzzles where room_id=ro.id)<>total then
   raise exception 'Der Flaggenpool ist noch nicht vollständig eingerichtet.';
  end if;
  update game.rooms set status='playing' where id=ro.id;
 elsif action='answer' then
  asked:=(payload->>'position')::integer;
  if exists(select 1 from game.color_flag_answers where room_id=ro.id and profile_id=pa.profile_id and position=asked) then
   return game.snapshot(ro.id,pa.profile_id);
  end if;
  if ro.status<>'playing' or pa.finished or asked is distinct from pa.cursor then
   raise exception 'Bitte beantworte die aktuelle Flagge.';
  end if;
  guess:=upper(payload->>'hex');
  if coalesce(guess,'') !~ '^#[0-9A-F]{6}$' then raise exception 'Ungültige Farbe.'; end if;
  select reference into strict reference_hex from game.color_flag_puzzles where room_id=ro.id and position=asked;
  insert into game.color_flag_answers(room_id,profile_id,position,hex,points)
   values(ro.id,pa.profile_id,asked,guess,game.color_flag_score(guess,reference_hex));
 elsif action='next' then
  if ro.status<>'playing' or pa.finished or (payload->>'position')::integer is distinct from pa.cursor then
   return game.snapshot(ro.id,pa.profile_id);
  end if;
  if not exists(select 1 from game.color_flag_answers where room_id=ro.id and profile_id=pa.profile_id and position=pa.cursor) then
   raise exception 'Bitte bestätige zuerst deine Farbe.';
  end if;
  update game.participants set cursor=cursor+1,finished=(cursor+1=total) where room_id=ro.id and profile_id=pa.profile_id;
  if (select count(*) from game.participants where room_id=ro.id and finished)=2 then
   update game.rooms set status='completed',finished_at=now() where id=ro.id;
  end if;
 else
  raise exception 'Diese Aktion ist für Color the Flag nicht verfügbar.';
 end if;
 update public.duel_events set version=version+1 where room_id=ro.id;
 return game.snapshot(ro.id,pa.profile_id);
end
$$;

revoke all on function game.color_linear(integer),game.color_lab_curve(double precision),game.color_lab(text),
 game.color_chroma_ratio(double precision),game.color_delta_e(double precision[],double precision[]),
 game.color_flag_score(text,text),game.color_flag_snapshot(game.rooms,game.participants),
 game.play_color_flag(text,jsonb,game.rooms,game.participants) from public,anon,authenticated;

-- Reuse the deployed room allocator, gateway rate limits, wait/ready flags,
-- membership checks, room lock, Realtime events and rematch identity locks.
-- Preserve functions' existing owner, grants and security configuration.
do $integration$
declare
 rpc text:=pg_get_functiondef('public.geoduel(text,jsonb)'::regprocedure);
 snap text:=pg_get_functiondef('game.snapshot(uuid,uuid)'::regprocedure);
 stats text:=pg_get_functiondef('game.stats(uuid)'::regprocedure);
 snap_marker text:=' v:=jsonb_build_object(''id'',r';
 active_marker text:='  return case when r is null then ''null''::jsonb else game.snapshot(r,u) end;';
 resume_marker text:='   return game.snapshot(old_r,u);';
 create_marker text:='   insert into public.duel_events(room_id) values(r);';
 join_marker text:='   r:=ro.id;';
 action_marker text:=' if action=''snapshot'' then return game.snapshot(r,u);end if;';
 rematch_marker text:='  insert into public.duel_events(room_id) values(old_r);';
 stats_marker text:='where p.profile_id=u and r.status=''completed''';
begin
 if (select count(*) from game.color_flag_catalog)<>195 then raise exception 'Expected 195 color flags'; end if;
 if strpos(snap,snap_marker)=0 or strpos(stats,stats_marker)=0 then
  raise exception 'Unexpected GeoDuel snapshot or statistics definition';
 end if;
 if strpos(rpc,active_marker)=0 or strpos(rpc,resume_marker)=0 or strpos(rpc,create_marker)=0
  or strpos(rpc,join_marker)=0 or strpos(rpc,action_marker)=0 or strpos(rpc,rematch_marker)=0 then
  raise exception 'Unexpected GeoDuel room workflow definition';
 end if;
 snap:=replace(snap,snap_marker,$sql$ if exists(select 1 from game.color_flag_rooms where room_id=r) then
  return game.color_flag_snapshot(ro,pa);
 end if;
$sql$||snap_marker);
 stats:=replace(stats,stats_marker,stats_marker||
  ' and not exists(select 1 from game.color_flag_rooms cf where cf.room_id=r.id)');
 rpc:=replace(rpc,active_marker,$sql$  if coalesce(payload->>'colorFlagVersion','')<>'1'
   and exists(select 1 from game.color_flag_rooms where room_id=r) then return 'null'::jsonb; end if;
$sql$||active_marker);
 rpc:=replace(rpc,resume_marker,$sql$   if coalesce(payload->>'colorFlagVersion','')<>'1'
    and exists(select 1 from game.color_flag_rooms where room_id=old_r) then
    raise exception 'Bitte aktualisiere GeoDuel für Color the Flag.';
   end if;
$sql$||resume_marker);
 rpc:=replace(rpc,create_marker,$sql$   if payload->>'mode'='color-flag' then
    if coalesce(payload->>'colorFlagVersion','')<>'1' or jsonb_typeof(payload->'flagCount') is distinct from 'number'
     or coalesce(payload->>'flagCount','') !~ '^([5-9]|1[0-9]|20)$' then
     raise exception 'Wähle zwischen 5 und 20 Flaggen.';
    end if;
    insert into game.color_flag_rooms(room_id,flag_count) values(r,(payload->>'flagCount')::integer);
   end if;
$sql$||create_marker);
 rpc:=replace(rpc,join_marker,join_marker||$sql$
   if coalesce(payload->>'colorFlagVersion','')<>'1'
    and exists(select 1 from game.color_flag_rooms where room_id=r) then
    raise exception 'Bitte aktualisiere GeoDuel für Color the Flag.';
   end if;$sql$);
 rpc:=replace(rpc,action_marker,$sql$ if exists(select 1 from game.color_flag_rooms where room_id=r) then
  if coalesce(payload->>'colorFlagVersion','')<>'1' then
   raise exception 'Bitte aktualisiere GeoDuel für Color the Flag.';
  end if;
  if action not in ('snapshot','ready','leave','rematch') then
   return game.play_color_flag(action,payload,ro,pa);
  end if;
 end if;
$sql$||action_marker);
 rpc:=replace(rpc,rematch_marker,$sql$  insert into game.color_flag_rooms(room_id,flag_count)
   select old_r,flag_count from game.color_flag_rooms where room_id=r;
$sql$||rematch_marker);
 execute snap;
 execute stats;
 execute rpc;
end
$integration$;

commit;
