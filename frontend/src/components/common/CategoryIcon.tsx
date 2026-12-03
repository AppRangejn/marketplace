import CableIcon from '@mui/icons-material/Cable';
import CategoryOutlinedIcon from '@mui/icons-material/CategoryOutlined';
import HeadphonesIcon from '@mui/icons-material/Headphones';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import LaptopMacIcon from '@mui/icons-material/LaptopMac';
import PhoneIphoneIcon from '@mui/icons-material/PhoneIphone';
import type { SvgIconProps } from '@mui/material';

const ICONS: Record<string, typeof CableIcon> = {
  smartphones: PhoneIphoneIcon,
  laptops: LaptopMacIcon,
  headphones: HeadphonesIcon,
  accessories: CableIcon,
  'smart-home': HomeOutlinedIcon,
};

export function CategoryIcon({
  slug,
  ...props
}: { slug: string } & SvgIconProps) {
  const Icon = ICONS[slug] ?? CategoryOutlinedIcon;
  return <Icon {...props} />;
}
