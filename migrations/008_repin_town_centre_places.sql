-- Places the research agents filed without a pin sat on their town centre, and some were
-- approved one by one there (Crystal Pools showed in Cape Town CBD). Approving now pins them
-- first (mapSpot). This puts the ones already live back in the agents' queue, so
-- "Approve all agent finds" re-pins them, or keeps them off the map if they can't be found.

-- Crystal Pools: Steenbras Nature Reserve parking on Clarence Drive (R44), near Gordon's Bay.
update places set lat = -34.1958, lng = 18.8222, updated_at = now()
  where id = 'eba4c3f8-f516-4788-96f0-41885af400f1' and lat = -33.9249 and lng = 18.4241;

with towns (name, lat, lng) as (values
  ('Johannesburg', -26.2041, 28.0473),
  ('Cape Town', -33.9249, 18.4241),
  ('Pretoria', -25.7479, 28.2293),
  ('Durban', -29.8587, 31.0218),
  ('Gqeberha', -33.9608, 25.6022),
  ('East London', -33.0153, 27.9116),
  ('Bloemfontein', -29.0852, 26.1596),
  ('Stellenbosch', -33.9321, 18.8602),
  ('Hermanus', -34.4187, 19.2345),
  ('George', -33.963, 22.4617),
  ('Knysna', -34.0363, 23.0471),
  ('Plettenberg Bay', -34.0527, 23.3716),
  ('Mossel Bay', -34.1831, 22.146),
  ('Jeffreys Bay', -34.0507, 24.9192),
  ('Ballito', -29.539, 31.214),
  ('Margate', -30.8636, 30.3705),
  ('Pietermaritzburg', -29.6006, 30.3794),
  ('Mbombela', -25.4658, 30.9853),
  ('Polokwane', -23.9045, 29.4689),
  ('Rustenburg', -25.6676, 27.2421),
  ('Kimberley', -28.7282, 24.7499),
  ('Paarl', -33.7342, 18.9621),
  ('Hilton', -29.5486, 30.3036),
  ('Howick', -29.4778, 30.2297),
  ('Scottburgh', -30.2861, 30.7531),
  ('Magaliesburg', -25.9989, 27.542),
  ('Franschhoek', -33.9133, 19.1169),
  ('Worcester', -33.6465, 19.4485),
  ('Langebaan', -33.0928, 18.0335),
  ('Hartbeespoort', -25.7472, 27.8939),
  ('Parys', -26.9033, 27.457),
  ('Clarens', -28.5167, 28.4167),
  ('St Lucia', -28.3772, 32.4147),
  ('Port Alfred', -33.5906, 26.8910)
)
update places p set status = 'pending', review_note = 'Found by agent. Re-check map pin: it was on the town centre.', updated_at = now()
  from towns t
  where p.status = 'published' and p.source = 'community' and p.city = t.name
    and abs(p.lat - t.lat) < 0.000001 and abs(p.lng - t.lng) < 0.000001;
