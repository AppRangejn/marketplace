import {
  Button,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
} from '@mui/material';
import { Form, Formik } from 'formik';
import { DATE_RANGE_PRESETS } from '../../constants/ui.constants';
import { lastDaysRange } from '../../utils/date';
import { dateRangeSchema, type DateRangeValues } from '../../validation';

export interface DateRangeFilterProps {
  value: DateRangeValues;
  onChange: (range: DateRangeValues) => void;
}

const presetOf = (range: DateRangeValues) =>
  DATE_RANGE_PRESETS.find((p) => {
    const r = lastDaysRange(p.days);
    return r.from === range.from && r.to === range.to;
  })?.days ?? null;

export function DateRangeFilter({ value, onChange }: DateRangeFilterProps) {
  return (
    <Stack
      direction={{ xs: 'column', md: 'row' }}
      spacing={2}
      sx={{ alignItems: { md: 'center' } }}
    >
      <ToggleButtonGroup
        size="small"
        exclusive
        color="primary"
        value={presetOf(value)}
        onChange={(_e, days: number | null) =>
          days && onChange(lastDaysRange(days))
        }
      >
        {DATE_RANGE_PRESETS.map((p) => (
          <ToggleButton key={p.days} value={p.days} sx={{ px: 2 }}>
            {p.label}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
      <Formik<DateRangeValues>
        initialValues={value}
        enableReinitialize
        validationSchema={dateRangeSchema}
        onSubmit={onChange}
      >
        {({ values, errors, handleChange, dirty }) => (
          <Form noValidate>
            <Stack
              direction="row"
              spacing={1}
              sx={{ alignItems: 'flex-start' }}
            >
              <TextField
                name="from"
                type="date"
                fullWidth={false}
                sx={{ width: 160 }}
                label="З"
                value={values.from}
                onChange={handleChange}
                error={!!errors.from}
                helperText={errors.from}
                slotProps={{ inputLabel: { shrink: true } }}
              />
              <TextField
                name="to"
                type="date"
                fullWidth={false}
                sx={{ width: 160 }}
                label="По"
                value={values.to}
                onChange={handleChange}
                error={!!errors.to}
                helperText={errors.to}
                slotProps={{ inputLabel: { shrink: true } }}
              />
              <Button
                type="submit"
                variant="outlined"
                disabled={!dirty}
                sx={{ height: 40, flexShrink: 0, whiteSpace: 'nowrap' }}
              >
                Застосувати
              </Button>
            </Stack>
          </Form>
        )}
      </Formik>
    </Stack>
  );
}
