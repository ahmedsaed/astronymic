import { ImageResponse } from 'next/og';
import { chartArtwork, skyArtwork, skySize, skyViewBox } from '../../../components/chart';
import { plot } from '../../../lib/plot';
import { chartImage, previewDrawing } from '../../../lib/social-preview';

export function GET(request: Request) {
  const drawing = previewDrawing(new URL(request.url).search);
  if (!drawing) return new Response('No chart to preview.', { status: 404 });
  const chart = plot(drawing.symbols, drawing.state.layout, drawing.branching);
  const scale = Math.min(1100 / chart.width, 440 / chart.height);
  // Center-crop the sky like the studio SVG, without stretching the artwork.
  const skyScale = Math.max(chartImage.width / skySize.width, chartImage.height / skySize.height);
  const skyWidth = skySize.width * skyScale;
  const skyHeight = skySize.height * skyScale;
  return new ImageResponse(
    <div style={{ position: 'relative', width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', backgroundImage: 'radial-gradient(ellipse at 50% 47%, #20323d 0%, #13232f 49%, #0f1925 85%)', border: '2px solid #735c3d', color: '#f8ead1' }}>
      <svg width={skyWidth} height={skyHeight} viewBox={skyViewBox} style={{ position: 'absolute', top: (chartImage.height - skyHeight) / 2 - 2, left: (chartImage.width - skyWidth) / 2 - 2 }}>
        {skyArtwork()}
      </svg>
      <div style={{ height: 95, display: 'flex', alignItems: 'center', fontSize: 29, letterSpacing: 7 }}>ASTRONYMIC</div>
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 440 }}>
        <svg width={chart.width * scale} height={chart.height * scale} viewBox={`0 0 ${chart.width} ${chart.height}`}>
          {chartArtwork(chart)}
        </svg>
      </div>
      <div style={{ height: 90, display: 'flex', alignItems: 'center', fontSize: 20, letterSpacing: 4, color: '#ddc795' }}>CONSTELLATION WRITING STUDIO</div>
    </div>,
    { width: chartImage.width, height: chartImage.height, headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=86400' } },
  );
}
