FROM ruby:3.4.13@sha256:c06fcd0ae2ea3125d5dd9f4456f6d09afecaa44fccef3c57ee1ac6912165232e

RUN apt-get update -qq && apt-get install -y build-essential libpq-dev

RUN mkdir -p /app
WORKDIR /app

COPY Gemfile* /app/
RUN bundle install

COPY . /app

EXPOSE 4666

CMD ["bash"]