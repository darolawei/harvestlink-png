import { useEffect, useState, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useDiagnoseCrop } from "@workspace/api-client-react";
import type { DiagnoseInputLanguage } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Stethoscope, AlertTriangle, ShieldCheck, HeartPulse, RefreshCw, Upload, Camera, Sparkles, ClipboardList, CalendarDays, MapPin } from "lucide-react";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const diagnoseSchema = z.object({
  cropType: z.string().min(2, "Crop type is required"),
  symptoms: z.string().min(10, "Please describe the symptoms in detail"),
  region: z.string().optional(),
  language: z.enum(["english", "tok_pisin"]).default("english"),
});

const diagnosePhotoSchema = z.object({
  cropType: z.string().optional(),
  notes: z.string().optional(),
  region: z.string().optional(),
  language: z.enum(["english", "tok_pisin"]).default("english"),
});

type DiagnoseFormValues = z.infer<typeof diagnoseSchema>;
type DiagnosePhotoFormValues = z.infer<typeof diagnosePhotoSchema>;

const urgencyCopy: Record<string, string> = {
  low: "Monitor",
  medium: "Treat soon",
  high: "Act today",
  critical: "Get help now",
};

function firstUsefulLine(value: unknown, fallback: string) {
  const text = String(value ?? "");
  return text
    .split(/\n|(?<=\.)\s+/)
    .map((line) => line.trim())
    .filter(Boolean)[0] ?? fallback;
}

export default function Diagnose() {
  const diagnose = useDiagnoseCrop();
  const [result, setResult] = useState<any | null>(null);
  const [activeTab, setActiveTab] = useState("text");
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [identifyCrop, setIdentifyCrop] = useState(false);

  // Photo state
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [isAnalyzingPhoto, setIsAnalyzingPhoto] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (videoRef.current && cameraStream) {
      videoRef.current.srcObject = cameraStream;
    }
  }, [cameraStream]);

  useEffect(() => {
    return () => {
      cameraStream?.getTracks().forEach((track) => track.stop());
    };
  }, [cameraStream]);

  const form = useForm<DiagnoseFormValues>({
    resolver: zodResolver(diagnoseSchema),
    defaultValues: {
      cropType: "",
      symptoms: "",
      region: "",
      language: "english",
    },
  });

  const photoForm = useForm<DiagnosePhotoFormValues>({
    resolver: zodResolver(diagnosePhotoSchema),
    defaultValues: {
      cropType: "",
      notes: "",
      region: "",
      language: "english",
    },
  });

  const onSubmitText = (data: DiagnoseFormValues) => {
    diagnose.mutate(
      { 
        data: {
          ...data,
          language: data.language as DiagnoseInputLanguage
        } 
      },
      {
        onSuccess: (res) => {
          setResult(res);
        }
      }
    );
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      stopCamera();
      setPhotoError(null);
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const stopCamera = () => {
    cameraStream?.getTracks().forEach((track) => track.stop());
    setCameraStream(null);
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  const startCamera = async () => {
    setPhotoError(null);

    if (!navigator.mediaDevices?.getUserMedia) {
      setPhotoError("Camera is not available in this browser. Upload a photo instead.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      setImagePreview(null);
      setImageFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      setCameraStream(stream);
    } catch (error) {
      console.error(error);
      setPhotoError("Camera access was blocked or unavailable. Upload a photo instead.");
    }
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video || !canvas || !video.videoWidth || !video.videoHeight) {
      setPhotoError("Camera is not ready yet. Try again in a moment.");
      return;
    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) {
      setPhotoError("Could not capture the camera image. Upload a photo instead.");
      return;
    }

    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setPhotoError("Could not capture the camera image. Upload a photo instead.");
          return;
        }

        const file = new File([blob], `crop-photo-${Date.now()}.jpg`, { type: "image/jpeg" });
        setImageFile(file);
        setImagePreview(URL.createObjectURL(blob));
        stopCamera();
      },
      "image/jpeg",
      0.92,
    );
  };

  const clearPhoto = () => {
    setImagePreview(null);
    setImageFile(null);
    setPhotoError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const onSubmitPhoto = async (data: DiagnosePhotoFormValues) => {
    if (!imageFile) return;

    setIsAnalyzingPhoto(true);
    setPhotoError(null);
    const formData = new FormData();
    formData.append("image", imageFile);
    if (data.cropType?.trim()) {
      formData.append("cropType", data.cropType.trim());
    }
    if (data.notes?.trim()) {
      formData.append("notes", data.notes.trim());
    }
    formData.append("identifyCrop", String(identifyCrop || !data.cropType?.trim()));
    if (data.region) formData.append("region", data.region);
    formData.append("language", data.language);

    try {
      const response = await fetch("/api/ai/diagnose-image", {
        method: "POST",
        body: formData,
        credentials: "include"
      });

      if (!response.ok) {
        throw new Error("Failed to diagnose image");
      }

      const resData = await response.json();
      setResult(resData);
    } catch (error) {
      console.error(error);
      setPhotoError("Photo diagnosis failed. Check that the API server is running and try again.");
    } finally {
      setIsAnalyzingPhoto(false);
    }
  };

  const resetForm = () => {
    setResult(null);
    if (activeTab === "text") {
      form.reset();
    } else {
      photoForm.reset();
      setIdentifyCrop(false);
      setImagePreview(null);
      setImageFile(null);
      setPhotoError(null);
      stopCamera();
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const treatmentCue = firstUsefulLine(result?.treatment, "Follow the AI treatment plan below.");
  const preventionCue = firstUsefulLine(result?.prevention, "Prevent spread and monitor nearby plants.");
  const urgency = result?.urgency ?? "medium";

  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="font-serif text-3xl font-bold text-foreground flex items-center gap-3">
          <Stethoscope className="h-8 w-8 text-primary" />
          AI Crop Diagnosis
        </h1>
        <p className="text-muted-foreground mt-2 text-lg">
          Diagnose crop problems from symptoms, live camera photos, or uploaded images with practical AI guidance for PNG farmers.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className={`${result ? "lg:col-span-5" : "lg:col-span-12"} transition-all duration-500`}>
          <Card className="border-border shadow-md">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <CardHeader className="bg-muted/30 border-b border-border/50 pb-0 pt-4 px-4 sm:px-6">
                <TabsList className="w-full grid grid-cols-2 mb-4">
                  <TabsTrigger value="text" className="min-w-0">Describe</TabsTrigger>
                  <TabsTrigger value="photo" className="min-w-0">Take Photo</TabsTrigger>
                </TabsList>
              </CardHeader>
              <CardContent className="p-4 sm:p-6">
                <TabsContent value="text" className="mt-0">
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmitText)} className="space-y-5">
                    <FormField
                      control={form.control}
                      name="cropType"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>What crop is affected?</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. Taro, Coffee, Sweet Potato" {...field} className="bg-background" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="symptoms"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Symptoms</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Describe the leaves, roots, spots, colors, bugs, or anything unusual..." 
                              className="resize-none h-32 bg-background"
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="language"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Language / Tok</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger className="bg-background">
                                  <SelectValue placeholder="Select language" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="english">English</SelectItem>
                                <SelectItem value="tok_pisin">Tok Pisin</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="region"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Region</FormLabel>
                            <FormControl>
                              <Input placeholder="Optional" {...field} className="bg-background" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <Button type="submit" className="w-full" disabled={diagnose.isPending}>
                      {diagnose.isPending ? "Analyzing..." : "Diagnose Crop"}
                    </Button>
                    {diagnose.isError && (
                      <Alert variant="destructive">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertDescription>
                          Diagnosis failed. Check that the API server is running and your OpenAI API key is configured.
                        </AlertDescription>
                      </Alert>
                    )}
                  </form>
                </Form>
                </TabsContent>

                <TabsContent value="photo" className="mt-0">
                <Form {...photoForm}>
                  <form onSubmit={photoForm.handleSubmit(onSubmitPhoto)} className="space-y-5">
                    
                    <div className="space-y-3">
                      <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                        Photo of Affected Crop
                      </label>
                      <div className="border-2 border-dashed rounded-lg bg-muted/20 p-3 sm:p-4">
                        <input 
                          type="file" 
                          accept="image/*" 
                          className="hidden" 
                          ref={fileInputRef}
                          onChange={handleImageChange}
                        />
                        <canvas ref={canvasRef} className="hidden" />

                        {cameraStream ? (
                          <div className="space-y-3">
                            <video
                              ref={videoRef}
                              autoPlay
                              muted
                              playsInline
                              className="h-64 w-full rounded-md bg-black object-cover"
                            />
                            <div className="grid grid-cols-2 gap-3">
                              <Button type="button" onClick={capturePhoto}>
                                <Camera className="mr-2 h-4 w-4" /> Snap Photo
                              </Button>
                              <Button type="button" variant="outline" onClick={stopCamera}>
                                Cancel
                              </Button>
                            </div>
                          </div>
                        ) : imagePreview ? (
                          <div className="w-full relative">
                            <img src={imagePreview} alt="Crop preview" className="w-full h-64 object-cover rounded-md" />
                            <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3">
                              <Button type="button" variant="outline" onClick={startCamera}>
                                <Camera className="mr-2 h-4 w-4" /> Retake
                              </Button>
                              <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()}>
                                <Upload className="mr-2 h-4 w-4" /> Upload
                              </Button>
                              <Button type="button" variant="outline" onClick={clearPhoto}>
                                Clear
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <div className="py-6 text-center">
                            <Camera className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                            <p className="text-sm font-medium text-foreground">Snap a live crop photo</p>
                            <p className="text-xs text-muted-foreground mt-1">Uploading an existing JPEG, PNG, or WebP is also supported</p>
                            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <Button type="button" onClick={startCamera}>
                                <Camera className="mr-2 h-4 w-4" /> Open Camera
                              </Button>
                              <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()}>
                                <Upload className="mr-2 h-4 w-4" /> Upload Photo
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                      {!imageFile && photoForm.formState.isSubmitted && (
                        <p className="text-sm font-medium text-destructive">Please select an image</p>
                      )}
                    </div>

                    <FormField
                      control={photoForm.control}
                      name="cropType"
                      render={({ field }) => (
                        <FormItem>
                          <div className="flex items-center justify-between gap-3">
                            <FormLabel>What crop is this?</FormLabel>
                            <Button
                              type="button"
                              size="sm"
                              variant={identifyCrop ? "default" : "outline"}
                              onClick={() => setIdentifyCrop((value) => !value)}
                            >
                              <Sparkles className="mr-2 h-4 w-4" /> AI identify
                            </Button>
                          </div>
                          <FormControl>
                            <Input
                              placeholder={identifyCrop ? "Optional when AI identify is on" : "e.g. Taro, Coffee, Sweet Potato"}
                              {...field}
                              className="bg-background"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={photoForm.control}
                      name="notes"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Field notes for AI</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Optional: when it started, affected leaves, pests seen, weather, soil, or nearby crops..."
                              className="resize-none h-24 bg-background"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <FormField
                        control={photoForm.control}
                        name="language"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Language / Tok</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger className="bg-background">
                                  <SelectValue placeholder="Select language" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="english">English</SelectItem>
                                <SelectItem value="tok_pisin">Tok Pisin</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={photoForm.control}
                        name="region"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Region</FormLabel>
                            <FormControl>
                              <Input placeholder="Optional" {...field} className="bg-background" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <Button type="submit" className="w-full" disabled={isAnalyzingPhoto || !imageFile}>
                      {isAnalyzingPhoto ? "Analyzing Photo..." : identifyCrop ? "Identify & Diagnose with AI" : "Diagnose from Photo"}
                    </Button>
                    {photoError && (
                      <Alert variant="destructive">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertDescription>{photoError}</AlertDescription>
                      </Alert>
                    )}
                  </form>
                </Form>
                </TabsContent>
              </CardContent>
            </Tabs>
          </Card>
        </div>

        {result && (
          <div className="lg:col-span-7 animate-in slide-in-from-right-8 duration-500">
            <Card className="border-border shadow-lg h-full border-t-4 border-t-primary">
              <CardHeader className="pb-4">
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-2xl font-serif">{result.disease}</CardTitle>
                    <div className="flex gap-2 mt-2">
                      <Badge variant="secondary" className="bg-secondary/20 text-secondary-foreground border border-secondary/30">
                        {result.confidence} Confidence
                      </Badge>
                      <Badge variant={result.urgency === 'high' || result.urgency === 'critical' ? 'destructive' : 'outline'}>
                        Urgency: {result.urgency || 'medium'}
                      </Badge>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-lg border border-border bg-muted/30 p-4">
                    <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
                      <Sparkles className="h-4 w-4 text-primary" /> AI Signal
                    </div>
                    <p className="mt-2 text-sm text-foreground">{urgencyCopy[urgency] ?? "Treat soon"}</p>
                  </div>
                  <div className="rounded-lg border border-border bg-muted/30 p-4">
                    <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
                      <ClipboardList className="h-4 w-4 text-primary" /> First Step
                    </div>
                    <p className="mt-2 text-sm text-foreground line-clamp-3">{treatmentCue}</p>
                  </div>
                  <div className="rounded-lg border border-border bg-muted/30 p-4">
                    <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
                      <CalendarDays className="h-4 w-4 text-primary" /> Next Check
                    </div>
                    <p className="mt-2 text-sm text-foreground">Recheck the crop in 2-3 days and compare new symptoms.</p>
                  </div>
                </div>

                <div className="rounded-lg border border-primary/20 bg-primary/5 p-4">
                  <h4 className="font-semibold text-sm mb-2 flex items-center text-primary">
                    <MapPin className="w-4 h-4 mr-2" /> AI Extension Officer Summary
                  </h4>
                  <p className="text-sm leading-relaxed text-foreground">
                    {preventionCue}
                  </p>
                </div>
                
                {result.symptoms_matched && result.symptoms_matched.length > 0 && (
                  <div className="bg-muted/40 p-4 rounded-lg border border-border/50">
                    <h4 className="font-semibold text-sm mb-2 text-muted-foreground flex items-center">
                      <AlertTriangle className="w-4 h-4 mr-2" /> Symptoms Matched
                    </h4>
                    <ul className="list-disc pl-5 text-sm space-y-1">
                      {result.symptoms_matched.map((sym: string, i: number) => (
                        <li key={i}>{sym}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div>
                  <h4 className="font-semibold text-lg mb-2 flex items-center text-primary">
                    <HeartPulse className="w-5 h-5 mr-2" /> Treatment Plan
                  </h4>
                  <p className="text-foreground leading-relaxed whitespace-pre-line bg-background p-4 rounded-lg border border-border">
                    {result.treatment}
                  </p>
                </div>

                <div>
                  <h4 className="font-semibold text-lg mb-2 flex items-center text-accent-foreground">
                    <ShieldCheck className="w-5 h-5 mr-2" /> Prevention
                  </h4>
                  <p className="text-foreground leading-relaxed bg-background p-4 rounded-lg border border-border">
                    {result.prevention}
                  </p>
                </div>

                {result.seek_expert && (
                  <Alert variant="destructive" className="mt-4">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>Expert Help Recommended</AlertTitle>
                    <AlertDescription>
                      This issue appears severe. We recommend contacting your local agricultural extension officer immediately.
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
              <CardFooter className="bg-muted/20 border-t border-border mt-auto p-4">
                <Button variant="outline" className="w-full" onClick={resetForm}>
                  <RefreshCw className="w-4 h-4 mr-2" /> Start New Diagnosis
                </Button>
              </CardFooter>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
