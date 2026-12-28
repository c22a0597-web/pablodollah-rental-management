-- Seed Pablodollah Rental Game product catalogue
insert into public.products (slug, product_name, category, description, features, daily_price, event_price, stock_quantity, sort_order, is_active)
values
  ('nintendo-switch-oled', 'Nintendo Switch OLED', 'personal', 'Vibrant 7-inch OLED handheld and docked console loaded with 15+ family and party favorites. Perfect for hangouts, weekend trips, and gatherings.', array['15+ games', 'Full set', '4 controllers', 'Dock included'], 49.00, 250.00, 3, 10, true),
  ('playbox-ps4', 'PlayBox PS4', 'personal', 'Complete plug-and-play PlayBox PS4 station with built-in monitor, 12+ hit games, 4 controllers, and HDMI cable included.', array['12+ games', 'Monitor included', '4 controllers', 'HDMI included'], 49.00, 250.00, 3, 20, true),
  ('playstation-5', 'PlayStation 5', 'personal', 'Experience lightning-fast load times and 4K gaming on PlayStation 5. Ready for epic gaming nights at home.', array['4K next-gen gaming', 'DualSense wireless controller', 'Top multiplayer titles', 'Full cables included'], 100.00, 300.00, 2, 30, true),
  ('nintendo-switch-event', 'Nintendo Switch Event', 'event', 'Crowd-pleasing Nintendo Switch event package tailored for birthday parties, corporate events, family days, and pop-ups.', array['Event-ready full set', '15+ party games', '4 controllers & dock', 'Selangor & KL coverage'], 49.00, 250.00, 3, 40, true),
  ('ps4-event', 'PlayStation 4 Event', 'event', 'Turn any hall, office, or celebration into a gaming zone with our complete PlayStation 4 event rental package.', array['Event-ready full set', '12+ multiplayer games', '4 controllers', 'Monitor & HDMI included'], 49.00, 250.00, 3, 50, true),
  ('ps5-event', 'PlayStation 5 Event', 'event', 'High-impact PlayStation 5 event setup designed for tournaments, weddings, brand activations, and VIP lounges.', array['Flagship 4K setup', 'Tournament-ready titles', 'Controllers included', 'Selangor & KL coverage'], 100.00, 300.00, 2, 60, true),
  ('projector-event', 'Projector Event', 'event', 'High-brightness HD projector package for big-screen multiplayer tournaments, movie nights, and event presentations.', array['HD bright display', 'Large screen projection', 'HDMI & power cables', 'Event-ready setup'], 30.00, 100.00, 4, 70, true),
  ('projector-addon', 'Projector Add-on', 'addon', 'Upgrade your personal console rental to a cinema-sized gaming screen for just RM30.', array['Console rental add-on', 'Compact HD projector', 'HDMI cable included', 'Quick plug-and-play'], 30.00, 100.00, 4, 80, true)
on conflict (slug) do update set
  product_name = excluded.product_name,
  category = excluded.category,
  description = excluded.description,
  features = excluded.features,
  daily_price = excluded.daily_price,
  event_price = excluded.event_price,
  sort_order = excluded.sort_order;
