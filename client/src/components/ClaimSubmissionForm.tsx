import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { AudioInput } from "./AudioInput";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { insertClaimSchema, type InsertClaim } from "@shared/schema";
import { useState } from "react";

interface ClaimSubmissionFormProps {
  onSubmit: (data: InsertClaim) => Promise<unknown>;
  isPending?: boolean;
}

export function ClaimSubmissionForm({ onSubmit, isPending }: ClaimSubmissionFormProps) {
  const [isTranscribing, setIsTranscribing] = useState(false);
  const form = useForm<InsertClaim>({
    resolver: zodResolver(insertClaimSchema),
    defaultValues: {
      text: "",
      category: "disaster",
      status: "under_review",
      sourceCount: 0,
    },
  });

  const handleTranscription = (text: string) => {
    const currentText = form.getValues("text");
    const newText = currentText ? `${currentText}\n\n${text}` : text;
    form.setValue("text", newText);
    setIsTranscribing(false);
  };

  const handleSubmit = async (data: InsertClaim) => {
    await onSubmit(data);
    form.reset({ ...form.getValues(), text: "" });
  };

  return (
    <Card className="p-6">
      <h3 className="text-xl font-semibold mb-4">Submit a Claim for Verification</h3>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="text"
            render={({ field }) => (
              <FormItem>
                <div className="flex items-center justify-between">
                  <FormLabel>Claim Text</FormLabel>
                  <AudioInput onTranscription={handleTranscription} isTranscribing={isTranscribing} />
                </div>
                <FormControl>
                  <Textarea
                    {...field}
                    placeholder="Enter the claim you want to verify or use the Record Audio button..."
                    className="min-h-32 resize-none"
                    data-testid="input-claim-text"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="category"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Crisis Category</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger data-testid="select-category">
                      <SelectValue placeholder="Select a category" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="disaster">Disaster</SelectItem>
                    <SelectItem value="health">Health</SelectItem>
                    <SelectItem value="social">Social</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button
            type="submit"
            className="w-full"
            disabled={isPending}
            data-testid="button-submit-claim"
          >
            {isPending ? "Submitting..." : "Submit for Verification"}
          </Button>
        </form>
      </Form>
    </Card>
  );
}
