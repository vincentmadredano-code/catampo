DROP POLICY IF EXISTS "Users manage own schedules" ON schedules;

CREATE POLICY "Allow update schedules"
ON schedules FOR UPDATE
USING (true)
WITH CHECK (true);

CREATE POLICY "Allow delete schedules"
ON schedules FOR DELETE
USING (true);
