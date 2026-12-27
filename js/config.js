(function (App) {
  "use strict";

  App.formatTwo = function formatTwo(n) {
    return n < 10 ? "0" + n : String(n);
  };

  App.CONFIG = {
    recipientName: "Mr.Psikologi",
    age: 20,
    dateShort: "02.01",
    dateLabel: "Jan 02",
    senderName: "Enji",

    coverSubtitle:
      "Made for January 2. Pick a track, make a wish, and take your time clicking through.",
    coverTagline: "Welcome to your twenties",

    playlist: [
      {
        id: "lover",
        title: "Lover",
        artist: "Taylor Swift",
        ytId: "-BjZmE2gEdg",
        query: "Taylor Swift Lover",
        matchTitle: "lover",
        matchArtist: "taylor swift"
      },
      {
        id: "older",
        title: "Older",
        artist: "Alec Benjamin",
        ytId: "wAfzEva5dh0",
        query: "Alec Benjamin Older",
        matchTitle: "older",
        matchArtist: "alec benjamin"
      },
      {
        id: "two-weeks",
        title: "Two Weeks From Twenty",
        artist: "Yellowcard",
        ytId: "0h9V6N9jW6s",
        query: "Yellowcard Two Weeks From Twenty",
        matchTitle: "two weeks from twenty",
        matchArtist: "yellowcard"
      },
      {
        id: "never-growing-up",
        title: "Here's to Never Growing Up",
        artist: "Avril Lavigne",
        ytId: "sXd2WxoOP5g",
        query: "Avril Lavigne Here's to Never Growing Up",
        matchTitle: "never growing up",
        matchArtist: "avril lavigne"
      },
      {
        id: "calgary",
        title: "Calgary",
        artist: "Tate McRae",
        ytId: "MTYJbCVBAsU",
        query: "Tate McRae Calgary",
        matchTitle: "calgary",
        matchArtist: "tate mcrae"
      },
      {
        id: "family-close",
        title: "Keep the Family Close",
        artist: "Drake",
        ytId: "1uU-27j3K_M",
        query: "Drake Keep the Family Close",
        matchTitle: "keep the family close",
        matchArtist: "drake"
      },
      {
        id: "call-my-friends",
        title: "Call My Friends",
        artist: "Shawn Mendes",
        ytId: "wrUI9CWF-BE",
        query: "Shawn Mendes Call My Friends",
        matchTitle: "call my friends",
        matchArtist: "shawn mendes"
      },
      {
        id: "send-my-love",
        title: "Send My Love",
        artist: "Adele",
        ytId: "fk4BbF7B29w",
        query: "Adele Send My Love To Your New Lover",
        matchTitle: "send my love",
        matchArtist: "adele"
      },
      {
        id: "good-life",
        title: "Good Life",
        artist: "G-Eazy & Kehlani",
        ytId: "FG9M0aEpJGE",
        query: "G-Eazy Kehlani Good Life",
        matchTitle: "good life",
        matchArtist: "g-eazy"
      },
      {
        id: "swim",
        title: "Swim",
        artist: "Chase Atlantic",
        ytId: "mC9v5FaLt84",
        query: "Chase Atlantic Swim",
        matchTitle: "swim",
        matchArtist: "chase atlantic"
      }
    ],

    giftParagraphs: [
      "Happy 20th birthday! I remembered January 2 was coming up, and honestly I really wanted to buy you an actual gift and send it over.",
      "The only problem is I do not know your address. So instead of showing up empty handed, I made this little website for you. Click through at your own pace."
    ],

    onlineParagraphs: [
      "It is kind of funny when you think about it. We have only ever known each other through screens and messages, yet talking to you has genuinely been one of the nicest parts of being online.",
      "Thank you for always being willing to listen to all my stories, my random rants, and everything in between without ever making it feel like a bother. Having someone that easy to talk to means a lot, and I am really glad we crossed paths."
    ],

    psikologiParagraphs: [
      "There is a reason I always call you Mr.Psikologi. You are the kind of person who actually pays attention, reads between the lines, and understands how people work.",
      "So for your 20th, here is my reminder. Do not get so busy understanding everyone else that you forget to look after your own head. You do not have to figure everything out at twenty. Rest when you need to, and go easy on yourself."
    ],

    fiveWishes: [
      {
        title: "Peace of mind",
        text: "Less overthinking at night, quieter mornings, and a headspace that feels calm and steady even when life gets busy."
      },
      {
        title: "Things clicking into place",
        text: "Everything you have been quietly working toward, your studies, your plans, and the goals you keep to yourself, slowly falling into place."
      },
      {
        title: "People who show up",
        text: "Good company, honest conversations that refill your energy, and people around you who genuinely care the way you care."
      },
      {
        title: "Steady health and energy",
        text: "Better sleep, days that do not drain you dry, and the strength to handle whatever 20 brings without losing who you are."
      },
      {
        title: "Unexpected good days",
        text: "Random laughs, small wins worth celebrating, and plenty of moments this year that make you glad you made it to twenty."
      }
    ],

    letterParagraphs: [
      "Twenty can feel loud sometimes, like suddenly you are supposed to have a whole plan figured out overnight. You really do not. Move at your own pace, trust where you are going, and stay the thoughtful person you already are.",
      "Sorry again I could not send you an actual gift since I do not know your address, so I hope this little birthday site makes up for it even a tiny bit. Wherever this new year takes you, I am quietly rooting for you. Have the best 20th birthday, Mr.Psikologi."
    ],

    finaleLine: "Happy 20th birthday, Mr.Psikologi. Hope this year is kind to you."
  };
})((window.BdayApp = window.BdayApp || {}));
