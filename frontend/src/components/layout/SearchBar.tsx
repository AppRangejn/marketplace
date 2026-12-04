import SearchIcon from '@mui/icons-material/Search';
import {
  Autocomplete,
  Box,
  Button,
  InputAdornment,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import {
  SEARCH_MAX_LENGTH,
  SEARCH_SUGGESTIONS_LIMIT,
} from '../../constants/product.constants';
import { ROUTES } from '../../constants/routes';
import { useDebounce } from '../../hooks/useDebounce';
import { useGetProductsQuery } from '../../store/api/productsApi';
import type { Product } from '../../types';
import { formatPrice } from '../../utils/format';
import { productImage } from '../../utils/image';

const MIN_QUERY_LENGTH = 2;

export function SearchBar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const urlSearch =
    location.pathname === ROUTES.catalog
      ? (params.get('search') ?? '').slice(0, SEARCH_MAX_LENGTH)
      : '';
  const [input, setInput] = useState(urlSearch);
  const [syncedSearch, setSyncedSearch] = useState(urlSearch);
  if (syncedSearch !== urlSearch) {
    setSyncedSearch(urlSearch);
    setInput(urlSearch);
  }
  const debounced = useDebounce(input.trim());

  const { data, isFetching } = useGetProductsQuery(
    { search: debounced, limit: SEARCH_SUGGESTIONS_LIMIT },
    { skip: debounced.length < MIN_QUERY_LENGTH },
  );
  const options =
    debounced.length >= MIN_QUERY_LENGTH ? (data?.items ?? []) : [];

  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    const q = input.trim();
    navigate(
      q ? `${ROUTES.catalog}?search=${encodeURIComponent(q)}` : ROUTES.catalog,
    );
  };

  return (
    <Box
      component="form"
      onSubmit={submit}
      role="search"
      sx={{ flex: 1, display: 'flex', minWidth: 0 }}
    >
      <Autocomplete<Product, false, false, true>
        freeSolo
        fullWidth
        options={options}
        loading={isFetching}
        filterOptions={(x) => x}
        inputValue={input}
        onInputChange={(_e, value, reason) =>
          reason !== 'reset' && setInput(value)
        }
        getOptionLabel={(o) => (typeof o === 'string' ? o : o.name)}
        onChange={(_e, value) => {
          if (value && typeof value !== 'string')
            navigate(ROUTES.product(value.id));
        }}
        noOptionsText="Нічого не знайдено"
        renderOption={({ key, ...props }, option) => (
          <Box component="li" key={key} {...props}>
            <Stack
              direction="row"
              spacing={1.5}
              sx={{ alignItems: 'center', width: '100%' }}
            >
              <Box
                component="img"
                src={productImage(option.imageUrl)}
                alt=""
                sx={{ width: 40, height: 40, objectFit: 'contain' }}
              />
              <Typography variant="body2" sx={{ flex: 1 }} noWrap>
                {option.name}
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 700 }}>
                {formatPrice(option.price)}
              </Typography>
            </Stack>
          </Box>
        )}
        renderInput={(props) => (
          <TextField
            {...props}
            placeholder="Я шукаю…"
            slotProps={{
              ...props.slotProps,
              htmlInput: {
                ...props.slotProps.htmlInput,
                maxLength: SEARCH_MAX_LENGTH,
              },
              input: {
                ...props.slotProps.input,
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon color="action" fontSize="small" />
                  </InputAdornment>
                ),
                sx: {
                  bgcolor: 'background.paper',
                  borderTopRightRadius: 0,
                  borderBottomRightRadius: 0,
                  pr: '8px !important',
                },
              },
            }}
          />
        )}
      />
      <Button
        type="submit"
        variant="contained"
        sx={{
          borderTopLeftRadius: 0,
          borderBottomLeftRadius: 0,
          px: 2.5,
          minHeight: 40,
        }}
      >
        Знайти
      </Button>
    </Box>
  );
}
