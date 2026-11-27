import React, { useRef, useState, useEffect } from 'react';
import { X, Eraser, Trash2, Check } from 'lucide-react';

interface DrawingCanvasProps {
  initialDrawing?: string;
  onSave: (dataUrl: string) => void;
  onClose: () => void;
}

const INK_SWATCHES = [
  { hex: '#E8E5DE', name: 'Bone White' },
  { hex: '#C5A46D', name: 'Muted Gold' },
  { hex: '#D4B684', name: 'Light Gold' },
  { hex: '#A3A3A3', name: 'Silver Gray' },
  { hex: '#8C734B', name: 'Deep Gold' },
  { hex: '#101112', name: 'Eraser', isEraser: true },
];

export const DrawingCanvas: React.FC<DrawingCanvasProps> = ({
  initialDrawing,
  onSave,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [color, setColor] = useState('#E8E5DE');
  const [brushSize, setBrushSize] = useState(3);
  const [isDrawing, setIsDrawing] = useState(false);
  const contextRef = useRef<CanvasRenderingContext2D | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * 2;
    canvas.height = rect.height * 2;
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;

    const context = canvas.getContext('2d');
    if (!context) return;

    context.scale(2, 2);
    context.lineCap = 'square';
    context.lineJoin = 'miter';
    context.strokeStyle = color;
    context.lineWidth = brushSize;
    contextRef.current = context;

    context.fillStyle = '#101112';
    context.fillRect(0, 0, rect.width, rect.height);

    if (initialDrawing) {
      const img = new Image();
      img.onload = () => {
        context.drawImage(img, 0, 0, rect.width, rect.height);
      };
      img.src = initialDrawing;
    }
  }, []);

  useEffect(() => {
    if (contextRef.current) {
      contextRef.current.strokeStyle = color;
      contextRef.current.lineWidth = brushSize;
    }
  }, [color, brushSize]);

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!contextRef.current || !canvasRef.current) return;

    let clientX, clientY;
    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    const rect = canvasRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    contextRef.current.beginPath();
    contextRef.current.moveTo(x, y);
    setIsDrawing(true);
    e.preventDefault();
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !contextRef.current || !canvasRef.current) return;

    let clientX, clientY;
    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    const rect = canvasRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    contextRef.current.lineTo(x, y);
    contextRef.current.stroke();
    e.preventDefault();
  };

  const stopDrawing = () => {
    if (contextRef.current) {
      contextRef.current.closePath();
    }
    setIsDrawing(false);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas || !contextRef.current) return;

    const rect = canvas.getBoundingClientRect();
    contextRef.current.fillStyle = '#101112';
    contextRef.current.fillRect(0, 0, rect.width, rect.height);
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const tempCanvas = document.createElement('canvas');
    const rect = canvas.getBoundingClientRect();
    tempCanvas.width = rect.width;
    tempCanvas.height = rect.height;
    const tempCtx = tempCanvas.getContext('2d');

    if (tempCtx) {
      tempCtx.drawImage(canvas, 0, 0, rect.width, rect.height);
      const dataUrl = tempCanvas.toDataURL('image/png');
      onSave(dataUrl);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#101112]/85 p-4">
      <div className="bg-[#1C1E20] w-full max-w-3xl border border-[#2B2E31] overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-3.5 flex items-center justify-between border-b border-[#2B2E31] bg-[#151618]">
          <div className="flex items-center gap-2.5">
            <div className="w-2 h-2 bg-[#C5A46D]" />
            <h3 className="text-sm font-semibold tracking-tight text-[#E8E5DE] uppercase">
              Sketch Canvas
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 border border-transparent hover:border-[#2B2E31] hover:bg-[#1C1E20] text-[#A3A3A3] hover:text-[#E8E5DE] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Toolbar */}
        <div className="px-6 py-3 flex flex-wrap gap-4 items-center justify-between bg-[#1C1E20] border-b border-[#2B2E31]">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-medium uppercase tracking-wider text-[#A3A3A3] mr-1">Ink:</span>
            {INK_SWATCHES.map((c) => (
              <button
                key={c.name}
                onClick={() => setColor(c.hex)}
                title={c.name}
                className={`w-6 h-6 border transition-colors relative cursor-pointer ${
                  color === c.hex
                    ? 'border-[#C5A46D] ring-1 ring-[#C5A46D]'
                    : 'border-[#3A3E42] hover:border-[#A3A3A3]'
                }`}
                style={{ backgroundColor: c.isEraser ? '#101112' : c.hex }}
              >
                {c.isEraser && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Eraser className="w-3.5 h-3.5 text-[#E8E5DE]" />
                  </div>
                )}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[11px] font-medium uppercase tracking-wider text-[#A3A3A3]">Stroke:</span>
            <input
              type="range"
              min="1"
              max="20"
              value={brushSize}
              onChange={(e) => setBrushSize(parseInt(e.target.value, 10))}
              className="w-24 accent-[#C5A46D] cursor-pointer h-1 bg-[#2B2E31]"
            />
            <span className="text-xs font-mono text-[#E8E5DE] w-8 text-right">{brushSize}px</span>
          </div>

          <button
            onClick={clearCanvas}
            title="Clear Canvas"
            className="px-3 py-1.5 border border-[#2B2E31] text-xs font-medium text-[#A3A3A3] hover:text-[#E8E5DE] hover:border-[#C5A46D] flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear
          </button>
        </div>

        {/* Canvas Area */}
        <div className="flex-1 bg-[#151618] p-6 flex justify-center items-center overflow-auto min-h-[350px]">
          <canvas
            ref={canvasRef}
            onMouseDown={startDrawing}
            onMouseMove={draw}
            onMouseUp={stopDrawing}
            onMouseLeave={stopDrawing}
            onTouchStart={startDrawing}
            onTouchMove={draw}
            onTouchEnd={stopDrawing}
            className="drawing-canvas cursor-crosshair border border-[#2B2E31] w-full h-[400px] max-w-full touch-none"
          />
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 flex items-center justify-end gap-2 bg-[#151618] border-t border-[#2B2E31]">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-[#2B2E31] text-xs font-medium text-[#A3A3A3] hover:text-[#E8E5DE] hover:bg-[#1C1E20] transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-5 py-2 text-xs font-semibold uppercase tracking-wider bg-[#C5A46D] text-[#101112] hover:bg-[#D4B684] transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            Insert Drawing
          </button>
        </div>
      </div>
    </div>
  );
};
