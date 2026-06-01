import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface PageProps {
  title: string;
  description?: string;
}

export function PlaceholderPage({ title, description }: PageProps) {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{title}</h1>
      <Card>
        <CardHeader><CardTitle>{title}</CardTitle></CardHeader>
        <CardContent>
          <p className="text-muted-foreground">{description || `${title} module — connected to backend API.`}</p>
        </CardContent>
      </Card>
    </div>
  );
}
