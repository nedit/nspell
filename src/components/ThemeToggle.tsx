import { Sun, Moon } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@project/components/ui/tooltip';

interface Props { isDark: boolean; toggle: () => void }

export default function ThemeToggle({ isDark, toggle }: Props) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={toggle}>
            {isDark
              ? <Sun className="h-4 w-4" />
              : <Moon className="h-4 w-4" />}
          </Button>
        </TooltipTrigger>
        <TooltipContent>{isDark ? 'Φωτεινό θέμα' : 'Σκοτεινό θέμα'}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
